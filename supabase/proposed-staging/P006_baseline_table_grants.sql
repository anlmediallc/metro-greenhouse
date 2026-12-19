-- PROPOSED (NOT APPLIED). Staging ONLY. Run AFTER 0001-0006 and BEFORE P007.
-- Idempotent: safe to run more than once.
--
-- Why: 0001-0006 create RLS policies but never set table privileges. Policies only filter rows;
-- a role still needs a table privilege first. Supabase may also have granted broad default
-- privileges to anon/authenticated. This script resets table privileges to a known minimal
-- baseline, so the later files add only what each role needs. RLS stays enabled on every table.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Reset: remove every table privilege from the two API-facing roles (service_role is untouched).
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Public storefront reads (rows limited by 0002 policies: published and non-deleted only).
GRANT SELECT ON public.brands, public.products, public.product_images, public.events TO anon, authenticated;

-- Server-side role check reads the signed-in user's own profile row (limited by 0006).
GRANT SELECT ON public.profiles TO authenticated;

-- The hold and RSVP RPCs from 0004 are executable by service_role only; that is unchanged here.
-- Deliberately not granted: any write privilege, and any access for anon to private tables.
