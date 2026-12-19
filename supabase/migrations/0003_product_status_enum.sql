-- 0003_product_status_enum.sql
-- Create a dedicated product_status_enum and migrate products.status from event_status_enum to product_status_enum
-- This migration is safe and deterministic. It maps existing values as:
--   draft -> draft
--   published -> published
--   cancelled -> archived
-- It changes the default to 'draft' and ensures NOT NULL is preserved.

DO $$ BEGIN
  -- Create the enum when absent; duplicate_object makes this safe on reruns.
  CREATE TYPE product_status_enum AS ENUM ('draft','published','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

-- Drop policies that depend on products.status before changing its type.
DO $$
BEGIN
  IF to_regclass('public.products') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM pg_policy
      WHERE polname = 'products_public_select_published'
        AND polrelid = to_regclass('public.products')
    ) THEN
      DROP POLICY products_public_select_published ON public.products;
    END IF;

    IF to_regclass('public.product_images') IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM pg_policy
         WHERE polname = 'product_images_public_select_on_published_product'
           AND polrelid = to_regclass('public.product_images')
       ) THEN
      DROP POLICY product_images_public_select_on_published_product ON public.product_images;
    END IF;
  END IF;
END$$;

-- Only proceed if products table exists and status column exists
DO $$
DECLARE
  has_products boolean;
  has_status boolean;
BEGIN
  SELECT to_regclass('public.products') IS NOT NULL INTO has_products;
  IF NOT has_products THEN
    RAISE NOTICE 'Table public.products does not exist; skipping product status migration.';
    RETURN;
  END IF;

  SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='status') INTO has_status;
  IF NOT has_status THEN
    RAISE NOTICE 'Column products.status not found; skipping type migrate. Consider adding status column in prior migration.';
    RETURN;
  END IF;

  -- Alter column type from whatever enum it is to the new product_status_enum
  -- Map values safely: cancelled -> archived, others map directly
  -- Use USING clause to convert existing values
  ALTER TABLE public.products ALTER COLUMN status DROP DEFAULT;
  ALTER TABLE public.products ALTER COLUMN status TYPE product_status_enum USING (
    CASE
      WHEN status::text = 'cancelled' THEN 'archived'::text
      WHEN status::text = 'published' THEN 'published'::text
      ELSE 'draft'::text
    END
  )::product_status_enum;

  -- Set default to draft (safer), keep NOT NULL
  ALTER TABLE public.products ALTER COLUMN status SET DEFAULT 'draft'::product_status_enum;
  ALTER TABLE public.products ALTER COLUMN status SET NOT NULL;

  COMMENT ON COLUMN public.products.status IS 'Product publication status. Migrated from event_status_enum in 0003_product_status_enum.sql';

  RAISE NOTICE 'Migrated products.status to product_status_enum and set default to draft.';
END$$;

-- Recreate or verify the public product read policy if present: require status = 'published' and deleted_at IS NULL
-- This ensures public reads remain restricted to published products.
DO $$
BEGIN
  IF to_regclass('public.products') IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'products'
         AND column_name = 'status'
     ) THEN
    EXECUTE $sql$
      CREATE POLICY products_public_select_published
        ON public.products
        FOR SELECT
        TO anon, authenticated
        USING (deleted_at IS NULL AND status = 'published');
    $sql$;
    COMMENT ON POLICY products_public_select_published ON public.products IS 'Public SELECT for published, non-deleted products (recreated by 0003_product_status_enum.sql)';
  END IF;

  IF to_regclass('public.product_images') IS NOT NULL
     AND to_regclass('public.products') IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'products'
         AND column_name = 'status'
     ) THEN
    EXECUTE $sql$
      CREATE POLICY product_images_public_select_on_published_product
        ON public.product_images
        FOR SELECT
        TO anon, authenticated
        USING (
          EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = public.product_images.product_id
              AND p.deleted_at IS NULL
              AND p.status = 'published'
          )
        );
    $sql$;
    COMMENT ON POLICY product_images_public_select_on_published_product ON public.product_images IS 'Public SELECT for images only when parent product is published and not deleted; recreated by 0003_product_status_enum.sql';
  END IF;
END$$;
