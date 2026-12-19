-- PROPOSED (NOT APPLIED). For the isolated prince-optimo-staging project ONLY.
-- Requires P006. Idempotent. Never run against the live production project.
-- Roles: owner and admin = full catalog access; manager = read everything, update request status.

CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role::text FROM public.profiles p WHERE p.id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_staff_role() IN ('owner', 'admin', 'manager'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_staff_role() IN ('owner', 'admin'), false);
$$;

REVOKE ALL ON FUNCTION public.current_staff_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Privilege-escalation guard. Roles are assigned only by the project owner through the SQL editor
-- or the service key, where there is no end-user JWT. Any change to profiles.role (or a new profile
-- row carrying a non-customer role) coming from a signed-in API user is rejected, even if a future
-- policy or grant mistake would otherwise allow it.
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    IF TG_OP = 'INSERT' AND NEW.role::text <> 'customer' THEN
      RAISE EXCEPTION 'Roles can only be assigned by the project owner' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Roles can only be changed by the project owner' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_role() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_profile_role ON public.profiles;
CREATE TRIGGER guard_profile_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

-- Staff can read all rows (including drafts and soft-deleted) for management screens.
GRANT SELECT ON public.brands, public.products, public.product_images, public.events,
  public.event_registrations, public.hold_requests, public.site_settings TO authenticated;

DROP POLICY IF EXISTS brands_staff_select ON public.brands;
CREATE POLICY brands_staff_select ON public.brands FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS products_staff_select ON public.products;
CREATE POLICY products_staff_select ON public.products FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS product_images_staff_select ON public.product_images;
CREATE POLICY product_images_staff_select ON public.product_images FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS events_staff_select ON public.events;
CREATE POLICY events_staff_select ON public.events FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS event_registrations_staff_select ON public.event_registrations;
CREATE POLICY event_registrations_staff_select ON public.event_registrations FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS hold_requests_staff_select ON public.hold_requests;
CREATE POLICY hold_requests_staff_select ON public.hold_requests FOR SELECT TO authenticated USING (public.is_staff());

DROP POLICY IF EXISTS site_settings_staff_select ON public.site_settings;
CREATE POLICY site_settings_staff_select ON public.site_settings FOR SELECT TO authenticated USING (public.is_staff());

-- profiles: only the 0006 self-row SELECT policy exists. No write grant and no write policy is
-- created, so a user can never change their own role through the API.
