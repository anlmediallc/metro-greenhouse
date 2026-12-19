-- dev_products.sql
-- Development-only seed for products. Uses deterministic UUIDs for stable references.

-- Ensure brand exists
SELECT 1 FROM brands WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1;

INSERT INTO products (id, slug, brand_id, name, short_description, origin, strength, size, price_cents, call_for_price, availability, is_new, status, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000101', 'sample-cig-1', '00000000-0000-0000-0000-000000000001', 'Very Long Product Name Example That Should Wrap Gracefully In The Card Layout', 'A sample cigar for UI showcase', 'Nicaragua', 'full', '6 x 52 Toro', 1299, false, 'available', true, 'published', now(), now()),
  ('00000000-0000-0000-0000-000000000102', 'sample-cig-2', '00000000-0000-0000-0000-000000000001', 'Unavailable Product', 'Out of stock for demo', 'Dominican Republic', 'medium', '5 x 50 Robusto', NULL, false, 'unavailable', false, 'published', now(), now()),
  ('00000000-0000-0000-0000-000000000103', 'sample-cig-3', '00000000-0000-0000-0000-000000000001', 'Call for Price Product', 'Price on request', 'Honduras', 'medium-full', '6 x 50 Toro', NULL, true, 'call', false, 'published', now(), now())
ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, name = EXCLUDED.name, short_description = EXCLUDED.short_description, origin = EXCLUDED.origin, strength = EXCLUDED.strength, size = EXCLUDED.size, price_cents = EXCLUDED.price_cents, call_for_price = EXCLUDED.call_for_price, availability = EXCLUDED.availability, is_new = EXCLUDED.is_new, updated_at = now();

-- Seed product images with deterministic ordering
INSERT INTO product_images (id, product_id, storage_path, alt_text, sort_order, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000101','/images/sample-1.jpg','Sample cigar',0,now(),now()),
  ('00000000-0000-0000-0000-000000000202','00000000-0000-0000-0000-000000000102','/images/sample-2.jpg','Unavailable sample cigar',0,now(),now()),
  ('00000000-0000-0000-0000-000000000203','00000000-0000-0000-0000-000000000103','/images/sample-3.jpg','Call for price sample',0,now(),now())
ON CONFLICT (id) DO UPDATE SET storage_path = EXCLUDED.storage_path, alt_text = EXCLUDED.alt_text, sort_order = EXCLUDED.sort_order, updated_at = now();
