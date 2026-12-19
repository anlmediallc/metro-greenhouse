-- PROPOSED (NOT APPLIED). Staging ONLY. Requires P006 and P007. Idempotent.
-- Writes use the signed-in user's own JWT, so RLS stays the final authority.
-- Two layers: row policies decide WHO, column grants decide WHICH COLUMNS.
-- No hard deletes: content is archived or soft-deleted (deleted_at).

-- Reset any broader write privileges first, so reruns converge on this exact set.
REVOKE INSERT, UPDATE ON public.brands, public.products, public.product_images, public.events,
  public.hold_requests, public.event_registrations, public.site_settings FROM authenticated;

-- Catalog content: column-limited. Columns the database maintains itself are excluded:
-- ids, timestamps, products.search_vector (trigger), events.seats_reserved and events.is_full
-- (maintained atomically by the RSVP function, so an admin cannot corrupt capacity).
GRANT INSERT (name, slug, description, logo_path, deleted_at) ON public.brands TO authenticated;
GRANT UPDATE (name, slug, description, logo_path, deleted_at) ON public.brands TO authenticated;

GRANT INSERT (slug, brand_id, name, short_description, description, origin, strength, size, price_cents,
  call_for_price, availability, is_new, staff_pick, limited_release, status, metadata, deleted_at)
  ON public.products TO authenticated;
GRANT UPDATE (slug, brand_id, name, short_description, description, origin, strength, size, price_cents,
  call_for_price, availability, is_new, staff_pick, limited_release, status, metadata, deleted_at)
  ON public.products TO authenticated;

GRANT INSERT (product_id, storage_path, alt_text, sort_order, metadata) ON public.product_images TO authenticated;
GRANT UPDATE (storage_path, alt_text, sort_order, metadata) ON public.product_images TO authenticated;

GRANT INSERT (slug, title, short_description, description, image_path, image_alt, start_at, end_at, location,
  capacity, status, age_21_plus, featured, metadata, deleted_at) ON public.events TO authenticated;
GRANT UPDATE (slug, title, short_description, description, image_path, image_alt, start_at, end_at, location,
  capacity, status, age_21_plus, featured, metadata, deleted_at) ON public.events TO authenticated;

GRANT INSERT (key, data) ON public.site_settings TO authenticated;
GRANT UPDATE (data) ON public.site_settings TO authenticated;

-- Customer requests: STATUS ONLY, for every staff role. Customer name, email, phone, notes,
-- quantities, product and event links cannot be edited through the API by anyone.
GRANT UPDATE (status) ON public.hold_requests TO authenticated;
GRANT UPDATE (status) ON public.event_registrations TO authenticated;

-- Row policies (owner and admin for content).
DROP POLICY IF EXISTS brands_admin_insert ON public.brands;
CREATE POLICY brands_admin_insert ON public.brands FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS brands_admin_update ON public.brands;
CREATE POLICY brands_admin_update ON public.brands FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_insert ON public.products;
CREATE POLICY products_admin_insert ON public.products FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS products_admin_update ON public.products;
CREATE POLICY products_admin_update ON public.products FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_images_admin_insert ON public.product_images;
CREATE POLICY product_images_admin_insert ON public.product_images FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS product_images_admin_update ON public.product_images;
CREATE POLICY product_images_admin_update ON public.product_images FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS events_admin_insert ON public.events;
CREATE POLICY events_admin_insert ON public.events FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS events_admin_update ON public.events;
CREATE POLICY events_admin_update ON public.events FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS site_settings_admin_insert ON public.site_settings;
CREATE POLICY site_settings_admin_insert ON public.site_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS site_settings_admin_update ON public.site_settings;
CREATE POLICY site_settings_admin_update ON public.site_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Customer requests: any staff role may update (columns limited to status above).
DROP POLICY IF EXISTS hold_requests_staff_update ON public.hold_requests;
CREATE POLICY hold_requests_staff_update ON public.hold_requests FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS event_registrations_staff_update ON public.event_registrations;
CREATE POLICY event_registrations_staff_update ON public.event_registrations FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- Intentionally absent: any DELETE grant or policy, and any write grant or policy on profiles or audit_logs.
-- Known limit: cancelling an RSVP here does not release seats; that needs a dedicated function
-- in the writer phase (see docs/staging-readiness.md).
