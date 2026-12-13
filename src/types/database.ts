export type AppRole = "ADMIN" | "STAFF_GRN" | "STAFF_FULFILMENT" | "CUSTOMER";

export type GrnStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "RETURNED"
  | "READY_FOR_POSTING"
  | "POSTED";

export type ImageApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REPLACEMENT_REQUESTED";

export type OrderStatus =
  | "NEW_ORDER"
  | "ACCEPTED"
  | "PICKING"
  | "PARTIALLY_AVAILABLE"
  | "PACKED"
  | "READY_FOR_DISPATCH"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentMethod = "COD" | "RAZORPAY";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type StockMovementType =
  | "GRN_POSTING"
  | "SALES_DEDUCTION"
  | "ORDER_RESERVATION"
  | "ORDER_RELEASE"
  | "RETURN"
  | "DAMAGE"
  | "MANUAL_ADJUSTMENT";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  image_url: string | null;
  is_primary: boolean;
  approval_status: ImageApprovalStatus;
  rejection_reason: string | null;
  uploaded_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface InventoryRecord {
  id: string;
  product_id: string;
  total_quantity: number;
  available_quantity: number;
  reserved_quantity: number;
  damaged_quantity: number;
  rejected_quantity: number;
  last_synced_at: string | null;
  updated_at: string;
}

export interface Product {
  id: string;
  gofrugal_product_id: string | null;
  sku: string;
  barcode: string | null;
  name: string;
  slug: string;
  category_id: string | null;
  brand: string | null;
  unit: string;
  package_size: string | null;
  mrp: number;
  selling_price: number;
  gst_percentage: number;
  description: string | null;
  is_active: boolean;
  is_ecommerce_visible: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  low_stock_threshold: number;
  safety_stock: number;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  product_images?: ProductImage[];
  inventory?: InventoryRecord | null;
}

export interface Supplier {
  id: string;
  name: string;
  code: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
}

export interface GrnItem {
  id: string;
  grn_id: string;
  product_id: string | null;
  barcode: string | null;
  sku: string | null;
  product_name: string;
  category_name: string | null;
  unit: string | null;
  quantity_received: number;
  quantity_accepted: number;
  quantity_rejected: number;
  purchase_rate: number;
  mrp: number;
  selling_price: number;
  gst_percentage: number;
  batch_number: string | null;
  expiry_date: string | null;
  remarks: string | null;
}

export interface Grn {
  id: string;
  grn_number: string;
  supplier_id: string;
  supplier_invoice_number: string;
  invoice_date: string;
  received_date: string;
  status: GrnStatus;
  remarks: string | null;
  total_amount: number;
  excel_file_path: string | null;
  excel_file_name: string | null;
  file_hash: string | null;
  created_by: string;
  submitted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  supplier?: Supplier;
  grn_items?: GrnItem[];
}

export interface StoreSettings {
  id: string;
  store_name: string;
  logo_url: string | null;
  business_address: string;
  contact_number: string;
  gstin: string;
  opening_hours: string;
  closing_hours: string;
  serviceable_pincodes: string[];
  delivery_areas: string[];
  min_order_amount: number;
  delivery_fee: number;
  free_delivery_threshold: number;
  delivery_slots: string[];
  order_cutoff_time: string;
  cancellation_policy: string;
  return_policy: string;
  default_low_stock_threshold: number;
}
