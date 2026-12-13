-- SPM SUPERMARKET: Transactional Inventory & GRN Functions + Initial Seed Data

-- ============================================================================
-- 1. ATOMIC GRN POSTING TO INVENTORY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.post_grn_to_inventory(
  p_grn_id uuid,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_grn grns%ROWTYPE;
  v_item RECORD;
  v_inv inventory%ROWTYPE;
  v_batch_id uuid;
  v_prev_available integer;
  v_new_available integer;
  v_items_posted integer := 0;
BEGIN
  SELECT * INTO v_grn FROM grns WHERE id = p_grn_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'GRN not found';
  END IF;

  IF v_grn.status NOT IN ('APPROVED', 'READY_FOR_POSTING') THEN
    RAISE EXCEPTION 'GRN must be APPROVED or READY_FOR_POSTING before posting. Current status: %', v_grn.status;
  END IF;

  FOR v_item IN SELECT * FROM grn_items WHERE grn_id = p_grn_id LOOP
    IF v_item.product_id IS NULL THEN
      RAISE EXCEPTION 'GRN item "%" is not mapped to a product record', v_item.product_name;
    END IF;

    -- Ensure inventory row exists
    INSERT INTO inventory (product_id, total_quantity, available_quantity, reserved_quantity, damaged_quantity, rejected_quantity)
    VALUES (v_item.product_id, 0, 0, 0, 0, 0)
    ON CONFLICT (product_id) DO NOTHING;

    SELECT * INTO v_inv FROM inventory WHERE product_id = v_item.product_id FOR UPDATE;
    v_prev_available := v_inv.available_quantity;
    v_new_available := v_prev_available + v_item.quantity_accepted;

    -- Upsert batch if batch_number provided
    v_batch_id := NULL;
    IF v_item.batch_number IS NOT NULL AND length(trim(v_item.batch_number)) > 0 THEN
      INSERT INTO product_batches (
        product_id, batch_number, expiry_date, purchase_rate, mrp, selling_price, quantity_available, grn_id
      )
      VALUES (
        v_item.product_id, trim(v_item.batch_number), v_item.expiry_date,
        v_item.purchase_rate, v_item.mrp, v_item.selling_price, v_item.quantity_accepted, p_grn_id
      )
      ON CONFLICT (product_id, batch_number) DO UPDATE SET
        quantity_available = product_batches.quantity_available + EXCLUDED.quantity_available,
        expiry_date = COALESCE(EXCLUDED.expiry_date, product_batches.expiry_date),
        purchase_rate = EXCLUDED.purchase_rate,
        mrp = EXCLUDED.mrp,
        selling_price = EXCLUDED.selling_price
      RETURNING id INTO v_batch_id;
    END IF;

    -- Update inventory quantities
    UPDATE inventory
    SET
      total_quantity = total_quantity + v_item.quantity_accepted,
      available_quantity = v_new_available,
      rejected_quantity = rejected_quantity + v_item.quantity_rejected
    WHERE product_id = v_item.product_id;

    -- Record stock movement
    INSERT INTO stock_movements (
      product_id, batch_id, movement_type, quantity_change,
      previous_available, new_available, reference_type, reference_id, notes, created_by
    )
    VALUES (
      v_item.product_id, v_batch_id, 'GRN_POSTING', v_item.quantity_accepted,
      v_prev_available, v_new_available, 'GRN', p_grn_id,
      'Posted from GRN ' || v_grn.grn_number, p_actor_id
    );

    v_items_posted := v_items_posted + 1;
  END LOOP;

  UPDATE grns
  SET status = 'POSTED', posted_by = p_actor_id, posted_at = now()
  WHERE id = p_grn_id;

  INSERT INTO grn_approvals (grn_id, action, from_status, to_status, reason, actor_id)
  VALUES (p_grn_id, 'POSTED', v_grn.status, 'POSTED', 'Stock posted to inventory', p_actor_id);

  INSERT INTO activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (p_actor_id, 'GRN_POSTED', 'GRN', p_grn_id::text, jsonb_build_object('grn_number', v_grn.grn_number, 'items_posted', v_items_posted));

  RETURN jsonb_build_object('success', true, 'items_posted', v_items_posted, 'grn_number', v_grn.grn_number);
END;
$$;

-- ============================================================================
-- 2. ATOMIC STOCK RESERVATION & RELEASE FOR ORDERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reserve_order_stock(
  p_product_id uuid,
  p_quantity integer,
  p_order_id uuid,
  p_actor_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv inventory%ROWTYPE;
  v_safety integer;
  v_prev_available integer;
  v_new_available integer;
BEGIN
  SELECT safety_stock INTO v_safety FROM products WHERE id = p_product_id;
  SELECT * INTO v_inv FROM inventory WHERE product_id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record not found for product %', p_product_id;
  END IF;

  IF (v_inv.available_quantity - COALESCE(v_safety, 0)) < p_quantity THEN
    RAISE EXCEPTION 'Insufficient available stock for product %', p_product_id;
  END IF;

  v_prev_available := v_inv.available_quantity;
  v_new_available := v_prev_available - p_quantity;

  UPDATE inventory
  SET
    available_quantity = v_new_available,
    reserved_quantity = reserved_quantity + p_quantity
  WHERE product_id = p_product_id;

  INSERT INTO stock_movements (
    product_id, movement_type, quantity_change,
    previous_available, new_available, reference_type, reference_id, notes, created_by
  )
  VALUES (
    p_product_id, 'ORDER_RESERVATION', -p_quantity,
    v_prev_available, v_new_available, 'ORDER', p_order_id,
    'Reserved for online order', p_actor_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.release_order_stock(
  p_product_id uuid,
  p_quantity integer,
  p_order_id uuid,
  p_actor_id uuid,
  p_reason text DEFAULT 'Order cancelled'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv inventory%ROWTYPE;
  v_prev_available integer;
  v_new_available integer;
  v_release integer;
BEGIN
  SELECT * INTO v_inv FROM inventory WHERE product_id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_release := LEAST(p_quantity, v_inv.reserved_quantity);
  v_prev_available := v_inv.available_quantity;
  v_new_available := v_prev_available + v_release;

  UPDATE inventory
  SET
    available_quantity = v_new_available,
    reserved_quantity = GREATEST(0, reserved_quantity - v_release)
  WHERE product_id = p_product_id;

  INSERT INTO stock_movements (
    product_id, movement_type, quantity_change,
    previous_available, new_available, reference_type, reference_id, notes, created_by
  )
  VALUES (
    p_product_id, 'ORDER_RELEASE', v_release,
    v_prev_available, v_new_available, 'ORDER', p_order_id,
    p_reason, p_actor_id
  );
END;
$$;

-- ============================================================================
-- 3. SEED DATA (Store Settings, Categories, Demo Suppliers & Demo Products)
-- ============================================================================

INSERT INTO store_settings (store_name, business_address, contact_number, gstin)
SELECT 'SPM SUPERMARKET', '124 Market Road, Green Park, Bengaluru 560001', '+91 98765 43210', '29AABCS1234F1Z5'
WHERE NOT EXISTS (SELECT 1 FROM store_settings);

INSERT INTO categories (name, slug, description, sort_order) VALUES
  ('Fruits and Vegetables', 'fruits-vegetables', 'Farm-fresh seasonal fruits and vegetables', 1),
  ('Dairy', 'dairy', 'Milk, curd, butter, cheese and paneer', 2),
  ('Bakery', 'bakery', 'Freshly baked breads, buns and cakes', 3),
  ('Snacks', 'snacks', 'Chips, namkeen, biscuits and munchies', 4),
  ('Beverages', 'beverages', 'Juices, tea, coffee and soft drinks', 5),
  ('Personal Care', 'personal-care', 'Soaps, shampoos, skincare and hygiene', 6),
  ('Household', 'household', 'Detergents, cleaners and home essentials', 7),
  ('Grocery Staples', 'grocery-staples', 'Rice, atta, dals, cooking oils and spices', 8),
  ('Frozen Foods', 'frozen-foods', 'Frozen peas, snacks and ice creams', 9)
ON CONFLICT (slug) DO NOTHING;

-- Clearly identified DEMO suppliers for initial testing
INSERT INTO suppliers (name, code, contact_person, phone, email, gstin, address) VALUES
  ('DEMO - FreshFarm Agro Distributors', 'SUP-DEMO-01', 'Rajesh Kumar', '+91 98450 11223', 'orders@freshfarm-demo.in', '29AAACF1111A1Z1', 'APMC Yard, Yeshwanthpur, Bengaluru'),
  ('DEMO - Metro FMCG Wholesale', 'SUP-DEMO-02', 'Anita Sharma', '+91 98450 44556', 'supply@metrofmcg-demo.in', '29AAACM2222B1Z2', 'Industrial Estate, Peenya, Bengaluru')
ON CONFLICT (code) DO NOTHING;

-- Clearly identified DEMO products with initial inventory
DO $$
DECLARE
  v_cat_fv uuid;
  v_cat_dairy uuid;
  v_cat_staples uuid;
  v_cat_snacks uuid;
  v_cat_bev uuid;
  v_p1 uuid;
  v_p2 uuid;
  v_p3 uuid;
  v_p4 uuid;
  v_p5 uuid;
  v_p6 uuid;
BEGIN
  SELECT id INTO v_cat_fv FROM categories WHERE slug = 'fruits-vegetables';
  SELECT id INTO v_cat_dairy FROM categories WHERE slug = 'dairy';
  SELECT id INTO v_cat_staples FROM categories WHERE slug = 'grocery-staples';
  SELECT id INTO v_cat_snacks FROM categories WHERE slug = 'snacks';
  SELECT id INTO v_cat_bev FROM categories WHERE slug = 'beverages';

  INSERT INTO products (sku, barcode, name, slug, category_id, brand, unit, package_size, mrp, selling_price, gst_percentage, description, is_active, is_ecommerce_visible, is_featured, is_bestseller)
  VALUES
    ('SPM-FV-001', '8901000000011', 'Fresh Organic Tomatoes', 'fresh-organic-tomatoes', v_cat_fv, 'SPM Fresh', '500 g', '500 g pack', 45.00, 34.00, 0, 'DEMO: Farm-fresh vine-ripened red tomatoes.', true, true, true, true),
    ('SPM-DY-001', '8901000000028', 'Nandini GoodLife Toned Milk', 'nandini-goodlife-toned-milk', v_cat_dairy, 'Nandini', '1 L', '1 L Tetra Pak', 72.00, 68.00, 0, 'DEMO: UHT processed toned milk with long shelf life.', true, true, true, true),
    ('SPM-ST-001', '8901000000035', 'Aashirvaad Shudh Chakki Atta', 'aashirvaad-shudh-chakki-atta', v_cat_staples, 'Aashirvaad', '5 kg', '5 kg bag', 310.00, 279.00, 5, 'DEMO: 100% whole wheat chakki atta for soft rotis.', true, true, true, true),
    ('SPM-ST-002', '8901000000042', 'Fortune Sunlite Refined Sunflower Oil', 'fortune-sunlite-sunflower-oil', v_cat_staples, 'Fortune', '1 L', '1 L pouch', 165.00, 145.00, 5, 'DEMO: Light and healthy refined sunflower oil.', true, true, false, true),
    ('SPM-SN-001', '8901000000059', 'Lays India Magic Masala Chips', 'lays-magic-masala', v_cat_snacks, 'Lays', '50 g', '50 g pack', 20.00, 20.00, 12, 'DEMO: Classic crispy potato chips with Indian spices.', true, true, false, false),
    ('SPM-BV-001', '8901000000066', 'Tropicana 100% Orange Juice', 'tropicana-orange-juice', v_cat_bev, 'Tropicana', '1 L', '1 L pack', 130.00, 112.00, 12, 'DEMO: 100% pure orange juice with no added sugar.', true, true, true, false)
  ON CONFLICT (sku) DO NOTHING;

  SELECT id INTO v_p1 FROM products WHERE sku = 'SPM-FV-001';
  SELECT id INTO v_p2 FROM products WHERE sku = 'SPM-DY-001';
  SELECT id INTO v_p3 FROM products WHERE sku = 'SPM-ST-001';
  SELECT id INTO v_p4 FROM products WHERE sku = 'SPM-ST-002';
  SELECT id INTO v_p5 FROM products WHERE sku = 'SPM-SN-001';
  SELECT id INTO v_p6 FROM products WHERE sku = 'SPM-BV-001';

  INSERT INTO inventory (product_id, total_quantity, available_quantity) VALUES
    (v_p1, 120, 120),
    (v_p2, 85, 85),
    (v_p3, 45, 45),
    (v_p4, 60, 60),
    (v_p5, 200, 200),
    (v_p6, 35, 35)
  ON CONFLICT (product_id) DO NOTHING;
END $$;
