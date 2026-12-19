-- dev_brands.sql
-- Development-only seed for brands (idempotent)

INSERT INTO brands (id, name, slug, description, logo_path, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Prince Optimo', 'prince-optimo', 'Sample brand for UI review.', NULL, now(), now())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug, description = EXCLUDED.description, updated_at = now();
