-- READ-ONLY verification for P006-P010 on the STAGING project. SELECT statements only.
-- Run only after applying P006-P010 to prince-optimo-staging. Every row should read PASS.
-- The audit_redact checks call a pure function on literal JSON; nothing is read or written.
WITH checks(check_name, passed) AS (
  VALUES
  -- helpers and role model
  ('enum member_role_enum has owner',
     EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'member_role_enum' AND e.enumlabel = 'owner')),
  ('is_staff and is_admin are definer functions',
     (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname IN ('is_staff','is_admin','current_staff_role') AND p.prosecdef) = 3),
  ('all helper and audit functions pin empty search_path',
     NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                 WHERE n.nspname = 'public'
                   AND p.proname IN ('current_staff_role','is_staff','is_admin','guard_profile_role','audit_redact','write_audit_log')
                   AND NOT (COALESCE(p.proconfig, ARRAY[]::text[]) @> ARRAY['search_path=""']))),
  ('anon cannot execute any helper function',
     NOT has_function_privilege('anon', 'public.is_admin()', 'EXECUTE')
     AND NOT has_function_privilege('anon', 'public.is_staff()', 'EXECUTE')
     AND NOT has_function_privilege('anon', 'public.current_staff_role()', 'EXECUTE')),
  ('authenticated cannot execute audit or guard functions',
     NOT has_function_privilege('authenticated', 'public.write_audit_log()', 'EXECUTE')
     AND NOT has_function_privilege('authenticated', 'public.guard_profile_role()', 'EXECUTE')
     AND NOT has_function_privilege('authenticated', 'public.audit_redact(text,jsonb)', 'EXECUTE')),

  -- privilege escalation
  ('profiles role guard trigger exists',
     EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'guard_profile_role' AND tgrelid = 'public.profiles'::regclass AND NOT tgisinternal)),
  ('authenticated has no write privilege on profiles',
     NOT has_any_column_privilege('authenticated', 'public.profiles', 'INSERT')
     AND NOT has_any_column_privilege('authenticated', 'public.profiles', 'UPDATE')
     AND NOT has_table_privilege('authenticated', 'public.profiles', 'DELETE')),
  ('no write policy on profiles or audit_logs',
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('profiles','audit_logs') AND cmd IN ('INSERT','UPDATE','DELETE','ALL'))),

  -- table privileges
  ('RLS enabled on every public table',
     NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity)),
  ('all expected public tables exist',
     (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
        AND c.relname IN ('brands','products','product_images','events','event_registrations','hold_requests',
                          'profiles','members','site_settings','audit_logs')) = 10),
  ('anon and authenticated have only expected table-level grants',
     NOT EXISTS (
       WITH expected_select(role_name, table_name) AS (
         VALUES
           ('anon','brands'), ('anon','products'), ('anon','product_images'), ('anon','events'),
           ('authenticated','brands'), ('authenticated','products'), ('authenticated','product_images'),
           ('authenticated','events'), ('authenticated','event_registrations'), ('authenticated','hold_requests'),
           ('authenticated','profiles'), ('authenticated','site_settings'), ('authenticated','audit_logs')
       ),
       api_roles(role_name) AS (VALUES ('anon'), ('authenticated')),
       privilege_types(privilege_type) AS
         (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'))
       SELECT 1
       FROM api_roles r
       CROSS JOIN pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       CROSS JOIN privilege_types p
       LEFT JOIN expected_select e ON e.role_name = r.role_name AND e.table_name = c.relname
       WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
         AND COALESCE(has_table_privilege(r.role_name, c.oid, p.privilege_type), false)
             IS DISTINCT FROM (p.privilege_type = 'SELECT' AND e.table_name IS NOT NULL)
     )),
  ('anon and authenticated have only expected column-level grants',
     NOT EXISTS (
       WITH expected_select(role_name, table_name) AS (
         VALUES
           ('anon','brands'), ('anon','products'), ('anon','product_images'), ('anon','events'),
           ('authenticated','brands'), ('authenticated','products'), ('authenticated','product_images'),
           ('authenticated','events'), ('authenticated','event_registrations'), ('authenticated','hold_requests'),
           ('authenticated','profiles'), ('authenticated','site_settings'), ('authenticated','audit_logs')
       ),
       expected_column_grants(role_name, table_name, privilege_type, column_names) AS (
         VALUES
           ('authenticated','brands','INSERT',ARRAY['name','slug','description','logo_path','deleted_at']),
           ('authenticated','brands','UPDATE',ARRAY['name','slug','description','logo_path','deleted_at']),
           ('authenticated','products','INSERT',ARRAY['slug','brand_id','name','short_description','description','origin','strength','size','price_cents','call_for_price','availability','is_new','staff_pick','limited_release','status','metadata','deleted_at']),
           ('authenticated','products','UPDATE',ARRAY['slug','brand_id','name','short_description','description','origin','strength','size','price_cents','call_for_price','availability','is_new','staff_pick','limited_release','status','metadata','deleted_at']),
           ('authenticated','product_images','INSERT',ARRAY['product_id','storage_path','alt_text','sort_order','metadata']),
           ('authenticated','product_images','UPDATE',ARRAY['storage_path','alt_text','sort_order','metadata']),
           ('authenticated','events','INSERT',ARRAY['slug','title','short_description','description','image_path','image_alt','start_at','end_at','location','capacity','status','age_21_plus','featured','metadata','deleted_at']),
           ('authenticated','events','UPDATE',ARRAY['slug','title','short_description','description','image_path','image_alt','start_at','end_at','location','capacity','status','age_21_plus','featured','metadata','deleted_at']),
           ('authenticated','site_settings','INSERT',ARRAY['key','data']),
           ('authenticated','site_settings','UPDATE',ARRAY['data']),
           ('authenticated','hold_requests','UPDATE',ARRAY['status']),
           ('authenticated','event_registrations','UPDATE',ARRAY['status'])
       ),
       expected_columns AS (
         SELECT role_name, table_name, privilege_type, unnest(column_names) AS column_name
         FROM expected_column_grants
       ),
       api_roles(role_name) AS (VALUES ('anon'), ('authenticated')),
       privilege_types(privilege_type) AS (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES'))
       SELECT 1
       FROM api_roles r
       CROSS JOIN information_schema.columns c
       CROSS JOIN privilege_types p
       LEFT JOIN expected_select s ON s.role_name = r.role_name AND s.table_name = c.table_name
       LEFT JOIN expected_columns e
         ON e.role_name = r.role_name AND e.table_name = c.table_name
        AND e.privilege_type = p.privilege_type AND e.column_name = c.column_name
       WHERE c.table_schema = 'public'
         AND COALESCE(has_column_privilege(r.role_name, c.table_schema || '.' || c.table_name, c.column_name, p.privilege_type), false)
             IS DISTINCT FROM (p.privilege_type = 'SELECT' AND s.table_name IS NOT NULL OR e.column_name IS NOT NULL)
     )),
  ('anon cannot read private tables',
     NOT EXISTS (SELECT 1 FROM information_schema.role_table_grants
                 WHERE grantee = 'anon' AND table_schema = 'public'
                   AND table_name IN ('profiles','members','site_settings','audit_logs','hold_requests','event_registrations'))),
  ('no unreviewed RLS policies exist on public or storage tables',
     NOT EXISTS (
       SELECT 1 FROM pg_policies
       WHERE (schemaname = 'public'
          OR (schemaname = 'storage' AND tablename = 'objects'))
         AND policyname NOT IN (
           'brands_public_select_non_deleted','brands_staff_select','brands_admin_insert','brands_admin_update',
           'products_public_select_published','products_staff_select','products_admin_insert','products_admin_update',
           'product_images_public_select_on_published_product','product_images_staff_select',
           'product_images_admin_insert','product_images_admin_update',
           'events_public_select_published','events_staff_select','events_admin_insert','events_admin_update',
           'event_registrations_staff_select','event_registrations_staff_update',
           'hold_requests_staff_select','hold_requests_staff_update','profiles_select_own',
           'site_settings_staff_select','site_settings_admin_insert','site_settings_admin_update',
           'audit_logs_admin_select','product_images_storage_staff_select',
           'product_images_storage_admin_insert','product_images_storage_admin_update',
           'product_images_storage_admin_delete'
         )
     )),
  ('all expected RLS policies exist on their intended tables and commands',
     NOT EXISTS (
       WITH expected(schemaname, tablename, policyname, cmd) AS (
         VALUES
           ('public','brands','brands_public_select_non_deleted','SELECT'),
           ('public','brands','brands_staff_select','SELECT'),
           ('public','brands','brands_admin_insert','INSERT'),
           ('public','brands','brands_admin_update','UPDATE'),
           ('public','products','products_public_select_published','SELECT'),
           ('public','products','products_staff_select','SELECT'),
           ('public','products','products_admin_insert','INSERT'),
           ('public','products','products_admin_update','UPDATE'),
           ('public','product_images','product_images_public_select_on_published_product','SELECT'),
           ('public','product_images','product_images_staff_select','SELECT'),
           ('public','product_images','product_images_admin_insert','INSERT'),
           ('public','product_images','product_images_admin_update','UPDATE'),
           ('public','events','events_public_select_published','SELECT'),
           ('public','events','events_staff_select','SELECT'),
           ('public','events','events_admin_insert','INSERT'),
           ('public','events','events_admin_update','UPDATE'),
           ('public','event_registrations','event_registrations_staff_select','SELECT'),
           ('public','event_registrations','event_registrations_staff_update','UPDATE'),
           ('public','hold_requests','hold_requests_staff_select','SELECT'),
           ('public','hold_requests','hold_requests_staff_update','UPDATE'),
           ('public','profiles','profiles_select_own','SELECT'),
           ('public','site_settings','site_settings_staff_select','SELECT'),
           ('public','site_settings','site_settings_admin_insert','INSERT'),
           ('public','site_settings','site_settings_admin_update','UPDATE'),
           ('public','audit_logs','audit_logs_admin_select','SELECT'),
           ('storage','objects','product_images_storage_staff_select','SELECT'),
           ('storage','objects','product_images_storage_admin_insert','INSERT'),
           ('storage','objects','product_images_storage_admin_update','UPDATE'),
           ('storage','objects','product_images_storage_admin_delete','DELETE')
       )
       SELECT 1 FROM expected e LEFT JOIN pg_policies p
         ON p.schemaname = e.schemaname AND p.tablename = e.tablename
        AND p.policyname = e.policyname AND p.cmd = e.cmd
       WHERE p.policyname IS NULL
     )
     AND (SELECT count(*) FROM pg_policies
          WHERE schemaname = 'public'
             OR schemaname = 'storage' AND tablename = 'objects') = 29),
  ('public read policies are restricted to their intended roles and data',
     (SELECT count(*) FROM pg_policies
      WHERE schemaname = 'public' AND policyname IN (
        'brands_public_select_non_deleted','products_public_select_published',
        'product_images_public_select_on_published_product','events_public_select_published')
        AND cmd = 'SELECT'
        AND roles = ARRAY['anon'::name,'authenticated'::name]
        AND (policyname <> 'brands_public_select_non_deleted' OR lower(qual) LIKE '%deleted_at%')
        AND (policyname <> 'products_public_select_published' OR (lower(qual) LIKE '%deleted_at%' AND lower(qual) LIKE '%published%'))
        AND (policyname <> 'product_images_public_select_on_published_product' OR lower(qual) LIKE '%exists%')
        AND (policyname <> 'events_public_select_published' OR (lower(qual) LIKE '%deleted_at%' AND lower(qual) LIKE '%published%'))) = 4),
  ('no policy uses a literal true expression',
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname IN ('public','storage') AND (qual = 'true' OR with_check = 'true'))),
  ('staff select policies exist on 7 tables',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND policyname LIKE '%\_staff\_select'
       AND cmd = 'SELECT' AND roles = ARRAY['authenticated'::name] AND qual LIKE '%is_staff%') = 7),
  ('admin write policies are restricted to is_admin',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'public'
       AND policyname IN ('brands_admin_insert','brands_admin_update','products_admin_insert','products_admin_update',
                          'product_images_admin_insert','product_images_admin_update','events_admin_insert',
                          'events_admin_update','site_settings_admin_insert','site_settings_admin_update')
       AND roles = ARRAY['authenticated'::name]
       AND CASE WHEN cmd = 'INSERT' THEN with_check LIKE '%is_admin%'
                WHEN cmd = 'UPDATE' THEN qual LIKE '%is_admin%' AND with_check LIKE '%is_admin%'
                ELSE false END) = 10),
  ('request status policies are restricted to staff',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'public'
       AND policyname IN ('hold_requests_staff_update','event_registrations_staff_update')
       AND cmd = 'UPDATE' AND roles = ARRAY['authenticated'::name]
       AND qual LIKE '%is_staff%' AND with_check LIKE '%is_staff%') = 2),
  ('profile and audit read policies remain restricted',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'public'
       AND ((policyname = 'profiles_select_own' AND tablename = 'profiles' AND cmd = 'SELECT'
             AND roles = ARRAY['authenticated'::name] AND qual LIKE '%auth.uid%' AND qual LIKE '%id%')
         OR (policyname = 'audit_logs_admin_select' AND tablename = 'audit_logs' AND cmd = 'SELECT'
             AND roles = ARRAY['authenticated'::name] AND qual LIKE '%is_admin%'))) = 2),

  -- manager and admin column limits
  -- audit log
  ('enabled audit triggers match all 8 expected tables and operations',
     (SELECT count(*) FROM pg_trigger tr
        JOIN pg_class c ON c.oid = tr.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND tr.tgname LIKE 'audit\_%' AND NOT tr.tgisinternal) = 8
     AND NOT EXISTS (
       SELECT 1 FROM (VALUES ('brands'),('products'),('product_images'),('events'),('hold_requests'),
                             ('event_registrations'),('site_settings'),('profiles')) expected(table_name)
       LEFT JOIN pg_class c ON c.relname = expected.table_name
       LEFT JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
       LEFT JOIN pg_trigger tr ON tr.tgrelid = c.oid AND tr.tgname = 'audit_' || expected.table_name
                              AND NOT tr.tgisinternal
       WHERE c.oid IS NULL OR n.oid IS NULL OR tr.oid IS NULL OR tr.tgfoid <> 'public.write_audit_log()'::regprocedure
          OR tr.tgenabled <> 'O' OR tr.tgtype <> 29
     )),
  ('audit_logs is not writable by API roles',
     NOT has_any_column_privilege('authenticated', 'public.audit_logs', 'INSERT')
     AND NOT has_any_column_privilege('authenticated', 'public.audit_logs', 'UPDATE')
     AND NOT has_table_privilege('authenticated', 'public.audit_logs', 'DELETE')
     AND NOT has_table_privilege('anon', 'public.audit_logs', 'SELECT')),
  ('audit_logs is readable only through an admin policy',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'audit_logs' AND cmd = 'SELECT' AND qual LIKE '%is_admin%') = 1),
  ('audit redaction drops hold personal data',
     NOT (public.audit_redact('hold_requests',
            '{"id":"00000000-0000-0000-0000-000000000000","name":"N","email":"e@example.test","phone":"1","notes":"n","preferred_pickup_window":"w","status":"pending","quantity":1}'::jsonb)
          ?| ARRAY['name','email','phone','notes','preferred_pickup_window'])
     AND public.audit_redact('hold_requests', '{"status":"pending","email":"e@example.test"}'::jsonb) ? 'status'),
  ('audit redaction drops RSVP and profile personal data',
     NOT (public.audit_redact('event_registrations', '{"id":"x","name":"N","email":"e@example.test","phone":"1","seats":2}'::jsonb) ?| ARRAY['name','email','phone'])
     AND NOT (public.audit_redact('profiles', '{"id":"x","role":"admin","display_name":"D","phone":"1"}'::jsonb) ?| ARRAY['display_name','phone'])),
  ('audit redaction is default-deny for unknown tables',
     public.audit_redact('some_new_table', '{"id":"x","secret":"s"}'::jsonb) = '{"id":"x"}'::jsonb),

  -- storage
  ('product-images bucket is public with exact size and MIME type limits',
     EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'product-images' AND public AND file_size_limit = 5242880
             AND allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']::text[])),
  ('no anonymous listing policy on storage objects',
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd = 'SELECT'
                 AND (roles::text LIKE '%anon%' OR roles::text LIKE '%public%'))),
  ('storage policies match the approved staff-read and admin-write set',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
        AND policyname IN ('product_images_storage_staff_select','product_images_storage_admin_insert',
                           'product_images_storage_admin_update','product_images_storage_admin_delete')
        AND roles = ARRAY['authenticated'::name]
        AND CASE WHEN policyname = 'product_images_storage_staff_select'
                   THEN cmd = 'SELECT' AND qual LIKE '%is_staff%'
                 WHEN policyname = 'product_images_storage_admin_insert'
                   THEN cmd = 'INSERT' AND with_check LIKE '%is_admin%' AND with_check LIKE '%product-images%'
                 WHEN policyname = 'product_images_storage_admin_update'
                   THEN cmd = 'UPDATE' AND qual LIKE '%is_admin%' AND with_check LIKE '%is_admin%'
                        AND with_check LIKE '%product-images%'
                 WHEN policyname = 'product_images_storage_admin_delete'
                   THEN cmd = 'DELETE' AND qual LIKE '%is_admin%' AND qual LIKE '%product-images%'
                 ELSE false END) = 4),
  ('storage uploads are path and extension constrained',
     (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
        AND policyname IN ('product_images_storage_admin_insert','product_images_storage_admin_update')
        AND with_check LIKE '%products/%' AND with_check LIKE '%jpe?g|png|webp%') = 2),

  -- customer RPCs unchanged
  ('hold and RSVP RPCs still restricted to service_role',
     has_function_privilege('service_role', 'public.create_hold_request(uuid,text,text,text,integer,text,text)', 'EXECUTE')
     AND NOT has_function_privilege('anon', 'public.create_hold_request(uuid,text,text,text,integer,text,text)', 'EXECUTE')
     AND NOT has_function_privilege('authenticated', 'public.create_hold_request(uuid,text,text,text,integer,text,text)', 'EXECUTE')
     AND NOT has_function_privilege('authenticated', 'public.create_event_registration(uuid,text,text,text,integer)', 'EXECUTE'))
)
SELECT CASE WHEN passed THEN 'PASS' ELSE 'FAIL' END AS result, check_name
FROM checks
ORDER BY passed, check_name;
