-- SPM SUPERMARKET: Initial PostgreSQL Schema
-- Covers all 26 core tables, enums, constraints, and indexes.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE app_role AS ENUM (
  'ADMIN',
  'STAFF_GRN',
  'STAFF_FULFILMENT',
  'CUSTOMER'
);

CREATE TYPE grn_status AS ENUM (
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'RETURNED',
  'READY_FOR_POSTING',
  'POSTED'
);

CREATE TYPE image_approval_status AS ENUM (
  'PENDING',
  'APPROVED',
  'REJECTED',
  'REPLACEMENT_REQUESTED'
);

CREATE TYPE order_status AS ENUM (
  'NEW_ORDER',
  'ACCEPTED',
  'PICKING',
  'PARTIALLY_AVAILABLE',
  'PACKED',
  'READY_FOR_DISPATCH',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED'
);

CREATE TYPE payment_method AS ENUM (
  'COD',
  'RAZORPAY'
);

CREATE TYPE payment_status AS ENUM (
  'PENDING',
  'PAID',
  'FAILED',
  'REFUNDED'
);

CREATE TYPE stock_movement_type AS ENUM (
  'GRN_POSTING',
  'SALES_DEDUCTION',
  'ORDER_RESERVATION',
  'ORDER_RELEASE',
  'RETURN',
  'DAMAGE',
  'MANUAL_ADJUSTMENT'
);

-- ============================================================================
-- 1. AUTHENTICATION AND USERS
-- ============================================================================

CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'CUSTOMER',
  assigned_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX idx_user_roles_role ON user_roles(role);

-- ============================================================================
-- 2. PRODUCT MANAGEMENT
-- ============================================================================

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gofrugal_product_id text UNIQUE,
  sku text NOT NULL UNIQUE,
  barcode text UNIQUE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  brand text,
  unit text NOT NULL DEFAULT '1 pc',
  package_size text,
  mrp numeric(12, 2) NOT NULL CHECK (mrp >= 0),
  selling_price numeric(12, 2) NOT NULL CHECK (selling_price >= 0),
  gst_percentage numeric(5, 2) NOT NULL DEFAULT 0 CHECK (gst_percentage >= 0 AND gst_percentage <= 100),
  description text,
  is_active boolean NOT NULL DEFAULT true,
  is_ecommerce_visible boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  low_stock_threshold integer NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
  safety_stock integer NOT NULL DEFAULT 0 CHECK (safety_stock >= 0),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_ecommerce ON products(is_active, is_ecommerce_visible);

CREATE TABLE product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  image_url text,
  is_primary boolean NOT NULL DEFAULT false,
  approval_status image_approval_status NOT NULL DEFAULT 'PENDING',
  rejection_reason text,
  uploaded_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product ON product_images(product_id);
CREATE INDEX idx_product_images_status ON product_images(approval_status);

CREATE TABLE product_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_number text NOT NULL,
  expiry_date date,
  purchase_rate numeric(12, 2) NOT NULL DEFAULT 0 CHECK (purchase_rate >= 0),
  mrp numeric(12, 2) NOT NULL DEFAULT 0 CHECK (mrp >= 0),
  selling_price numeric(12, 2) NOT NULL DEFAULT 0 CHECK (selling_price >= 0),
  quantity_available integer NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  grn_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, batch_number)
);

CREATE INDEX idx_product_batches_product ON product_batches(product_id);
CREATE INDEX idx_product_batches_expiry ON product_batches(expiry_date);

-- ============================================================================
-- 3. SUPPLIERS AND GRN
-- ============================================================================

CREATE TABLE suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE,
  contact_person text,
  phone text,
  email text,
  gstin text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE grns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_number text NOT NULL UNIQUE,
  supplier_id uuid NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
  supplier_invoice_number text NOT NULL,
  invoice_date date NOT NULL,
  received_date date NOT NULL,
  status grn_status NOT NULL DEFAULT 'DRAFT',
  remarks text,
  total_amount numeric(14, 2) NOT NULL DEFAULT 0,
  excel_file_path text,
  excel_file_name text,
  file_hash text,
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  submitted_at timestamptz,
  approved_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  posted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supplier_id, supplier_invoice_number)
);

CREATE INDEX idx_grns_status ON grns(status);
CREATE INDEX idx_grns_supplier ON grns(supplier_id);
CREATE INDEX idx_grns_file_hash ON grns(file_hash);

CREATE TABLE grn_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_id uuid NOT NULL REFERENCES grns(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  barcode text,
  sku text,
  product_name text NOT NULL,
  category_name text,
  unit text,
  quantity_received integer NOT NULL CHECK (quantity_received >= 0),
  quantity_accepted integer NOT NULL CHECK (quantity_accepted >= 0),
  quantity_rejected integer NOT NULL CHECK (quantity_rejected >= 0),
  purchase_rate numeric(12, 2) NOT NULL CHECK (purchase_rate >= 0),
  mrp numeric(12, 2) NOT NULL CHECK (mrp >= 0),
  selling_price numeric(12, 2) NOT NULL CHECK (selling_price >= 0),
  gst_percentage numeric(5, 2) NOT NULL DEFAULT 0 CHECK (gst_percentage >= 0 AND gst_percentage <= 100),
  batch_number text,
  expiry_date date,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_grn_qty_consistency CHECK (quantity_received = quantity_accepted + quantity_rejected)
);

CREATE INDEX idx_grn_items_grn ON grn_items(grn_id);
CREATE INDEX idx_grn_items_product ON grn_items(product_id);

CREATE TABLE grn_import_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  storage_path text,
  file_hash text,
  uploaded_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  total_rows integer NOT NULL DEFAULT 0,
  successful_rows integer NOT NULL DEFAULT 0,
  failed_rows integer NOT NULL DEFAULT 0,
  grn_id uuid REFERENCES grns(id) ON DELETE SET NULL,
  grn_number text,
  import_status text NOT NULL DEFAULT 'PENDING',
  error_summary jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE grn_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_id uuid NOT NULL REFERENCES grns(id) ON DELETE CASCADE,
  action text NOT NULL,
  from_status grn_status,
  to_status grn_status NOT NULL,
  reason text,
  actor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_grn_approvals_grn ON grn_approvals(grn_id);

-- ============================================================================
-- 4. INVENTORY
-- ============================================================================

CREATE TABLE inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  total_quantity integer NOT NULL DEFAULT 0 CHECK (total_quantity >= 0),
  available_quantity integer NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
  reserved_quantity integer NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  damaged_quantity integer NOT NULL DEFAULT 0 CHECK (damaged_quantity >= 0),
  rejected_quantity integer NOT NULL DEFAULT 0 CHECK (rejected_quantity >= 0),
  last_synced_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES product_batches(id) ON DELETE SET NULL,
  movement_type stock_movement_type NOT NULL,
  quantity_change integer NOT NULL,
  previous_available integer NOT NULL,
  new_available integer NOT NULL,
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at DESC);

-- ============================================================================
-- 5. CUSTOMERS
-- ============================================================================

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  email text,
  loyalty_points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  landmark text,
  city text NOT NULL,
  state text NOT NULL,
  pincode text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_customer_addresses_customer ON customer_addresses(customer_id);

-- ============================================================================
-- 6. SHOPPING CARTS
-- ============================================================================

CREATE TABLE carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);

-- ============================================================================
-- 7. ORDERS & FULFILMENT
-- ============================================================================

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  address_id uuid REFERENCES customer_addresses(id) ON DELETE SET NULL,
  delivery_address_snapshot jsonb NOT NULL,
  status order_status NOT NULL DEFAULT 'NEW_ORDER',
  payment_method payment_method NOT NULL DEFAULT 'COD',
  payment_status payment_status NOT NULL DEFAULT 'PENDING',
  subtotal numeric(12, 2) NOT NULL CHECK (subtotal >= 0),
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  delivery_fee numeric(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  delivery_slot text,
  customer_notes text,
  packing_notes text,
  invoice_number text UNIQUE,
  idempotency_key text UNIQUE,
  assigned_to uuid REFERENCES profiles(id) ON DELETE SET NULL,
  gofrugal_order_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name text NOT NULL,
  sku text NOT NULL,
  barcode text,
  unit text,
  quantity_ordered integer NOT NULL CHECK (quantity_ordered > 0),
  quantity_picked integer NOT NULL DEFAULT 0 CHECK (quantity_picked >= 0),
  is_unavailable boolean NOT NULL DEFAULT false,
  substitution_note text,
  mrp numeric(12, 2) NOT NULL,
  unit_price numeric(12, 2) NOT NULL,
  gst_percentage numeric(5, 2) NOT NULL DEFAULT 0,
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0,
  line_total numeric(12, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE TABLE order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status order_status,
  to_status order_status NOT NULL,
  notes text,
  changed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_status_history_order ON order_status_history(order_id);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method payment_method NOT NULL,
  status payment_status NOT NULL DEFAULT 'PENDING',
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  provider_order_id text,
  provider_payment_id text,
  provider_signature text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE delivery_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  assigned_staff_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  driver_name text,
  driver_phone text,
  vehicle_number text,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. SYSTEM TABLES
-- ============================================================================

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  target_role app_role,
  title text NOT NULL,
  message text NOT NULL,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

CREATE TABLE activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  actor_role app_role,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_logs_created ON activity_logs(created_at DESC);

CREATE TABLE store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name text NOT NULL DEFAULT 'SPM SUPERMARKET',
  logo_url text,
  business_address text NOT NULL DEFAULT 'Main Road, Supermarket Complex',
  contact_number text NOT NULL DEFAULT '+91 98765 43210',
  gstin text NOT NULL DEFAULT '29AABCS1234F1Z5',
  opening_hours text NOT NULL DEFAULT '07:00',
  closing_hours text NOT NULL DEFAULT '22:00',
  serviceable_pincodes text[] NOT NULL DEFAULT ARRAY['560001', '560002', '560003'],
  delivery_areas text[] NOT NULL DEFAULT ARRAY['City Center', 'Green Park', 'Market Road'],
  min_order_amount numeric(12, 2) NOT NULL DEFAULT 199.00,
  delivery_fee numeric(12, 2) NOT NULL DEFAULT 25.00,
  free_delivery_threshold numeric(12, 2) NOT NULL DEFAULT 499.00,
  delivery_slots jsonb NOT NULL DEFAULT '["08:00 AM - 10:00 AM", "10:00 AM - 01:00 PM", "04:00 PM - 07:00 PM", "07:00 PM - 09:30 PM"]'::jsonb,
  order_cutoff_time text NOT NULL DEFAULT '21:00',
  cancellation_policy text NOT NULL DEFAULT 'Orders can be cancelled before packing starts.',
  return_policy text NOT NULL DEFAULT 'Damaged or expired items can be returned within 24 hours of delivery.',
  default_low_stock_threshold integer NOT NULL DEFAULT 10,
  updated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE integration_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'GOFRUGAL',
  sync_type text NOT NULL,
  status text NOT NULL,
  records_processed integer NOT NULL DEFAULT 0,
  records_failed integer NOT NULL DEFAULT 0,
  error_message text,
  idempotency_key text,
  payload jsonb,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- UPDATED_AT TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_user_roles_updated_at BEFORE UPDATE ON user_roles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_product_images_updated_at BEFORE UPDATE ON product_images FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_product_batches_updated_at BEFORE UPDATE ON product_batches FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_grns_updated_at BEFORE UPDATE ON grns FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_customer_addresses_updated_at BEFORE UPDATE ON customer_addresses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_carts_updated_at BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_cart_items_updated_at BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_delivery_assignments_updated_at BEFORE UPDATE ON delivery_assignments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_store_settings_updated_at BEFORE UPDATE ON store_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- AUTO-CREATE PROFILE & CUSTOMER ON AUTH SIGNUP
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_role app_role;
  v_name text;
BEGIN
  v_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'CUSTOMER');

  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (NEW.id, v_name, NEW.email, NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role)
  ON CONFLICT (user_id) DO NOTHING;

  IF v_role = 'CUSTOMER' THEN
    INSERT INTO public.customers (user_id, full_name, email, phone)
    VALUES (NEW.id, v_name, NEW.email, NEW.raw_user_meta_data->>'phone')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
