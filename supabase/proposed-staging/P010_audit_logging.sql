-- PROPOSED (NOT APPLIED). Staging ONLY. Requires P007. Idempotent.
-- Trigger-based audit trail that never copies customer personal data.
-- Rows are written by a privileged trigger function, so no API role needs INSERT on audit_logs.
-- Only owner and admin can read the log, and nobody can change or remove entries through the API.

REVOKE ALL ON public.audit_logs FROM anon, authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());

-- Decides what may be recorded for a row. Default-deny: unknown tables log the id only.
--   Catalog content tables (public marketing content): the full row, minus the search vector.
--   hold_requests / event_registrations: only a fixed allowlist of non-personal columns.
--     Name, email, phone, notes and pickup preferences are never copied.
--   profiles: id and role only (display name and phone are personal).
CREATE OR REPLACE FUNCTION public.audit_redact(p_table text, p_row jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  allow text[];
BEGIN
  IF p_row IS NULL THEN
    RETURN NULL;
  END IF;

  IF p_table IN ('brands', 'products', 'product_images', 'events', 'site_settings') THEN
    RETURN p_row - 'search_vector';
  END IF;

  allow := CASE p_table
    WHEN 'hold_requests' THEN ARRAY['id', 'product_id', 'quantity', 'status', 'requested_at', 'expires_at']
    WHEN 'event_registrations' THEN ARRAY['id', 'event_id', 'seats', 'status', 'created_at']
    WHEN 'profiles' THEN ARRAY['id', 'role']
    ELSE ARRAY['id']
  END;

  RETURN COALESCE(
    (SELECT jsonb_object_agg(j.key, j.value) FROM jsonb_each(p_row) AS j WHERE j.key = ANY (allow)),
    '{}'::jsonb
  );
END;
$$;

REVOKE ALL ON FUNCTION public.audit_redact(text, jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.write_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_rec jsonb;
  old_rec jsonb;
BEGIN
  new_rec := public.audit_redact(TG_TABLE_NAME, CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END);
  old_rec := public.audit_redact(TG_TABLE_NAME, CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END);

  INSERT INTO public.audit_logs (actor_id, actor_email, action, table_name, record_id, changes)
  VALUES (
    (SELECT auth.uid()),
    (SELECT auth.jwt() ->> 'email'),
    lower(TG_OP),
    TG_TABLE_NAME,
    NULLIF(COALESCE(new_rec ->> 'id', old_rec ->> 'id'), '')::uuid,
    jsonb_build_object('old', old_rec, 'new', new_rec)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.write_audit_log() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['brands','products','product_images','events','hold_requests','event_registrations','site_settings','profiles']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', 'audit_' || t, t);
    EXECUTE format(
      'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.write_audit_log()',
      'audit_' || t, t);
  END LOOP;
END$$;

-- Notes:
-- * Customer hold and RSVP functions run as service_role with no end-user JWT, so those rows have
--   actor_id NULL, which identifies them as customer-originated.
-- * site_settings has a text primary key, so its record_id is NULL.
-- * Changes to profiles.role made in the SQL editor are logged with actor_id NULL.
-- * The actor_email column holds the staff member's own email, which is intentional accountability.
-- * audit_logs has no retention purge; if one is needed later, run it as the project owner.
