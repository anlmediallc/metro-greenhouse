-- PROPOSED (NOT APPLIED). Staging ONLY. Requires P007. Idempotent.
-- Public-read bucket for product images; only owner/admin may write.
--
-- Design notes:
-- * The bucket is public, so image URLs work for anonymous visitors WITHOUT any SELECT policy on
--   storage.objects. Omitting the public SELECT policy stops anonymous clients from listing every
--   object through the Storage API. Only staff can list.
-- * Size and type limits are enforced by the bucket. SVG is excluded because it can carry scripts.
-- * Uploads must follow one path shape: products/<product uuid>/<file name>.<jpg|jpeg|png|webp>
--   so objects cannot be written elsewhere in the bucket or traverse with "..".

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Remove the broad public listing policy if an earlier draft created it.
DROP POLICY IF EXISTS product_images_storage_public_read ON storage.objects;

DROP POLICY IF EXISTS product_images_storage_staff_select ON storage.objects;
CREATE POLICY product_images_storage_staff_select ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'product-images' AND public.is_staff());

DROP POLICY IF EXISTS product_images_storage_admin_insert ON storage.objects;
CREATE POLICY product_images_storage_admin_insert ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_admin()
    AND name ~* '^products/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z0-9][a-z0-9._-]{0,100}\.(jpe?g|png|webp)$'
    AND name !~ '\.\.'
  );

DROP POLICY IF EXISTS product_images_storage_admin_update ON storage.objects;
CREATE POLICY product_images_storage_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_admin()
    AND name ~* '^products/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z0-9][a-z0-9._-]{0,100}\.(jpe?g|png|webp)$'
    AND name !~ '\.\.'
  );

DROP POLICY IF EXISTS product_images_storage_admin_delete ON storage.objects;
CREATE POLICY product_images_storage_admin_delete ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_admin());

-- If the SQL editor reports "must be owner of table objects", create these policies from
-- Storage > Policies in the dashboard using the same expressions.
