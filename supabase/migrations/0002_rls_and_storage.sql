-- SPM SUPERMARKET: Row Level Security (RLS) & Storage Policies

-- ============================================================================
-- ROLE HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'ADMIN'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('ADMIN', 'STAFF_GRN', 'STAFF_FULFILMENT')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_grn_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('ADMIN', 'STAFF_GRN')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_fulfilment_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('ADMIN', 'STAFF_FULFILMENT')
  );
$$;

-- ============================================================================
-- ENABLE RLS ON ALL 26 TABLES
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE grns ENABLE ROW LEVEL SECURITY;
ALTER TABLE grn_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE grn_import_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE grn_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PROFILES & USER ROLES
-- ============================================================================

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid() OR is_staff());

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid() OR is_admin());

CREATE POLICY "Users can view own role" ON user_roles
  FOR SELECT USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "Admin manages user roles" ON user_roles
  FOR ALL USING (is_admin());

-- ============================================================================
-- CATEGORIES, PRODUCTS, IMAGES, BATCHES
-- ============================================================================

CREATE POLICY "Anyone can view active categories" ON categories
  FOR SELECT USING (is_active = true OR is_staff());

CREATE POLICY "GRN staff and Admin manage categories" ON categories
  FOR ALL USING (is_grn_staff());

CREATE POLICY "Public can view ecommerce visible products" ON products
  FOR SELECT USING ((is_active = true AND is_ecommerce_visible = true) OR is_staff());

CREATE POLICY "GRN staff and Admin manage products" ON products
  FOR ALL USING (is_grn_staff());

CREATE POLICY "Public can view approved product images" ON product_images
  FOR SELECT USING (approval_status = 'APPROVED' OR is_staff());

CREATE POLICY "GRN staff can insert/update product images" ON product_images
  FOR INSERT WITH CHECK (is_grn_staff());

CREATE POLICY "Admin and GRN staff can update/delete product images" ON product_images
  FOR UPDATE USING (is_grn_staff());

CREATE POLICY "Admin and GRN staff can delete product images" ON product_images
  FOR DELETE USING (is_grn_staff());

CREATE POLICY "Staff can view product batches" ON product_batches
  FOR SELECT USING (is_staff());

CREATE POLICY "GRN staff and Admin manage product batches" ON product_batches
  FOR ALL USING (is_grn_staff());

-- ============================================================================
-- SUPPLIERS & GRN
-- ============================================================================

CREATE POLICY "GRN staff and Admin view suppliers" ON suppliers
  FOR SELECT USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin manage suppliers" ON suppliers
  FOR ALL USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin view grns" ON grns
  FOR SELECT USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin create/update grns" ON grns
  FOR INSERT WITH CHECK (is_grn_staff());

CREATE POLICY "GRN staff and Admin update grns" ON grns
  FOR UPDATE USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin view grn items" ON grn_items
  FOR SELECT USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin manage grn items" ON grn_items
  FOR ALL USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin view import logs" ON grn_import_logs
  FOR SELECT USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin insert import logs" ON grn_import_logs
  FOR INSERT WITH CHECK (is_grn_staff());

CREATE POLICY "GRN staff and Admin view grn approvals" ON grn_approvals
  FOR SELECT USING (is_grn_staff());

CREATE POLICY "GRN staff and Admin insert grn approvals" ON grn_approvals
  FOR INSERT WITH CHECK (is_grn_staff());

-- ============================================================================
-- INVENTORY & STOCK MOVEMENTS
-- ============================================================================

CREATE POLICY "Public can view inventory availability" ON inventory
  FOR SELECT USING (true);

CREATE POLICY "Staff can update inventory via controlled flows" ON inventory
  FOR ALL USING (is_staff());

CREATE POLICY "Staff can view stock movements" ON stock_movements
  FOR SELECT USING (is_staff());

CREATE POLICY "Staff can insert stock movements" ON stock_movements
  FOR INSERT WITH CHECK (is_staff());

-- ============================================================================
-- CUSTOMERS & ADDRESSES
-- ============================================================================

CREATE POLICY "Customer views own record or staff views" ON customers
  FOR SELECT USING (user_id = auth.uid() OR is_staff());

CREATE POLICY "Customer updates own record" ON customers
  FOR UPDATE USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "Customer manages own addresses" ON customer_addresses
  FOR ALL USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.user_id = auth.uid())
    OR is_staff()
  );

-- ============================================================================
-- CARTS & CART ITEMS
-- ============================================================================

CREATE POLICY "Customer manages own cart" ON carts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Customer manages own cart items" ON cart_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM carts ct
      JOIN customers c ON c.id = ct.customer_id
      WHERE ct.id = cart_id AND c.user_id = auth.uid()
    )
  );

-- ============================================================================
-- ORDERS, ITEMS, HISTORY, PAYMENTS, DELIVERY
-- ============================================================================

CREATE POLICY "Customer views own orders or fulfilment/admin views" ON orders
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.user_id = auth.uid())
    OR is_fulfilment_staff()
  );

CREATE POLICY "Customer creates own orders" ON orders
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Fulfilment staff and Admin update orders" ON orders
  FOR UPDATE USING (is_fulfilment_staff());

CREATE POLICY "Order items visible to owner and fulfilment staff" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid()
    )
    OR is_fulfilment_staff()
  );

CREATE POLICY "Order items insert by customer" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Order items update by fulfilment staff" ON order_items
  FOR UPDATE USING (is_fulfilment_staff());

CREATE POLICY "Order status history visible to owner and fulfilment staff" ON order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid()
    )
    OR is_fulfilment_staff()
  );

CREATE POLICY "Order status history insert by owner or fulfilment" ON order_status_history
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid()
    )
    OR is_fulfilment_staff()
  );

CREATE POLICY "Payments visible to owner and fulfilment staff" ON payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.id = order_id AND c.user_id = auth.uid()
    )
    OR is_fulfilment_staff()
  );

CREATE POLICY "Delivery assignments managed by fulfilment staff" ON delivery_assignments
  FOR ALL USING (is_fulfilment_staff());

-- ============================================================================
-- SYSTEM TABLES
-- ============================================================================

CREATE POLICY "Users see own or role notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid() OR target_role = get_my_role() OR is_admin());

CREATE POLICY "Users update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "Staff can insert notifications" ON notifications
  FOR INSERT WITH CHECK (is_staff());

CREATE POLICY "Admin views activity logs" ON activity_logs
  FOR SELECT USING (is_admin());

CREATE POLICY "Authenticated users insert activity logs" ON activity_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Anyone can view store settings" ON store_settings
  FOR SELECT USING (true);

CREATE POLICY "Admin manages store settings" ON store_settings
  FOR ALL USING (is_admin());

CREATE POLICY "Admin views integration logs" ON integration_logs
  FOR SELECT USING (is_admin());

CREATE POLICY "Admin manages integration logs" ON integration_logs
  FOR ALL USING (is_admin());

-- ============================================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', true),
  ('grn-documents', 'grn-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "GRN staff upload product images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND is_grn_staff());

CREATE POLICY "GRN staff update/delete product images" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND is_grn_staff());

CREATE POLICY "GRN staff and Admin read private grn documents" ON storage.objects
  FOR SELECT USING (bucket_id = 'grn-documents' AND is_grn_staff());

CREATE POLICY "GRN staff upload private grn documents" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'grn-documents' AND is_grn_staff());
