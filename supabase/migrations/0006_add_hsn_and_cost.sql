-- Add optional GoFrugal HSN code and cost price columns to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS hsn_code text,
  ADD COLUMN IF NOT EXISTS cost_price numeric(12, 2) CHECK (cost_price IS NULL OR cost_price >= 0),
  ADD COLUMN IF NOT EXISTS main_distributor text;

CREATE INDEX IF NOT EXISTS idx_products_hsn_code ON public.products (hsn_code) WHERE hsn_code IS NOT NULL;
