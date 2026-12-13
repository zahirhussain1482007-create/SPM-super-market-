-- SPM SUPERMARKET: Seed verified grocery product images for DEMO products
-- Inserts APPROVED primary images so the customer storefront renders real product photos immediately.

INSERT INTO public.product_images (product_id, storage_path, image_url, is_primary, approval_status)
SELECT p.id, 'seed/' || p.sku || '.jpg', v.url, true, 'APPROVED'
FROM public.products p
JOIN (VALUES
  ('SPM-FV-001', 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=500&q=80'),
  ('SPM-DY-001', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=500&q=80'),
  ('SPM-ST-001', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&q=80'),
  ('SPM-ST-002', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&q=80'),
  ('SPM-SN-001', 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=500&q=80'),
  ('SPM-BV-001', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=500&q=80')
) AS v(sku, url) ON p.sku = v.sku
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);
