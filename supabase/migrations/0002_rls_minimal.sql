-- 0002_rls_minimal.sql
-- Minimal Row Level Security (RLS) policies for Sprint 4A
-- Enables RLS on application tables and grants minimal public read access
-- WRITE and ADMIN policies are explicitly deferred to Sprint 4B.

-- Notes:
-- * This migration is safe to run on a fresh database (it checks for table existence).
-- * Policies use explicit names and target the 'anon' and 'authenticated' roles used by Supabase frontends.

DO $$
BEGIN
  -- BRANDS: Allow public select for non-deleted brands
  IF to_regclass('public.brands') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS brands_public_select_non_deleted ON public.brands';
    EXECUTE $sql$
      CREATE POLICY brands_public_select_non_deleted
        ON public.brands
        FOR SELECT
        TO anon, authenticated
        USING (deleted_at IS NULL);
    $sql$;
    COMMENT ON POLICY brands_public_select_non_deleted ON public.brands IS 'Public SELECT for non-deleted brands; admin/write policies deferred to Sprint 4B';
  END IF;

  -- PRODUCTS: Allow public select only for published, non-deleted products
  IF to_regclass('public.products') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.products ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS products_public_select_published ON public.products';
    -- Use existing status column if present; otherwise no broad public policy is created.
    PERFORM 1 FROM information_schema.columns WHERE table_name='products' AND column_name='status';
    IF FOUND THEN
      EXECUTE $sql$
        CREATE POLICY products_public_select_published
          ON public.products
          FOR SELECT
          TO anon, authenticated
          USING (deleted_at IS NULL AND status = 'published');
      $sql$;
      COMMENT ON POLICY products_public_select_published ON public.products IS 'Public SELECT for published, non-deleted products; write/admin policies deferred to Sprint 4B';
    ELSE
      -- Do not create an overly broad public policy if publication state is missing
      RAISE NOTICE 'products.status column not found; skipping public product SELECT policy. Add a publication-state field in a subsequent migration.';
    END IF;
  END IF;

  -- PRODUCT_IMAGES: Allow public select only if the referenced product is readable (published & not deleted)
  IF to_regclass('public.product_images') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS product_images_public_select_on_published_product ON public.product_images';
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
    COMMENT ON POLICY product_images_public_select_on_published_product ON public.product_images IS 'Public SELECT for images only when parent product is published and not deleted; admin/write policies deferred to Sprint 4B';
  END IF;

  -- EVENTS: Allow public select only for published, non-deleted events
  IF to_regclass('public.events') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.events ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS events_public_select_published ON public.events';
    EXECUTE $sql$
      CREATE POLICY events_public_select_published
        ON public.events
        FOR SELECT
        TO anon, authenticated
        USING (deleted_at IS NULL AND status = 'published');
    $sql$;
    COMMENT ON POLICY events_public_select_published ON public.events IS 'Public SELECT for published, non-deleted events; admin/write policies deferred to Sprint 4B';
  END IF;

  -- Protected tables: enable RLS but do not add public SELECT policies
  -- event_registrations, hold_requests, profiles, members, site_settings, audit_logs
  IF to_regclass('public.event_registrations') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.event_registrations IS 'RLS enabled. No public SELECT policy added in Sprint 4A. Write/admin policies deferred to Sprint 4B.';
  END IF;

  IF to_regclass('public.hold_requests') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.hold_requests ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.hold_requests IS 'RLS enabled. No public SELECT policy added in Sprint 4A. Write/admin policies deferred to Sprint 4B.';
  END IF;

  IF to_regclass('public.profiles') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.profiles IS 'RLS enabled. No public SELECT policy added in Sprint 4A. Profiles remain protected.';
  END IF;

  IF to_regclass('public.members') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.members ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.members IS 'RLS enabled. No public SELECT policy added in Sprint 4A.';
  END IF;

  IF to_regclass('public.site_settings') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.site_settings IS 'RLS enabled. No public SELECT policy added in Sprint 4A.';
  END IF;

  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY';
    COMMENT ON TABLE public.audit_logs IS 'RLS enabled. Audit logs protected; no public SELECT policy in Sprint 4A.';
  END IF;

END $$;

-- End of 0002_rls_minimal.sql
