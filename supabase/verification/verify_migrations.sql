-- Read-only verification for migrations 0001 through 0006.
-- Run only after applying the migrations to the intended isolated Supabase project.
-- Every statement in this file is SELECT-only; it does not change schema, data, or grants.

WITH
required_tables(table_name) AS (
  VALUES
    ('brands'),
    ('products'),
    ('product_images'),
    ('events'),
    ('event_registrations'),
    ('hold_requests'),
    ('profiles'),
    ('members'),
    ('site_settings'),
    ('audit_logs')
),
table_checks AS (
  SELECT
    'table:' || required_tables.table_name AS check_name,
    to_regclass('public.' || required_tables.table_name) IS NOT NULL AS passed,
    CASE
      WHEN to_regclass('public.' || required_tables.table_name) IS NOT NULL THEN 'present'
      ELSE 'missing public table'
    END AS details
  FROM required_tables
),
required_enums(type_name, expected_labels) AS (
  VALUES
    ('product_strength_enum', ARRAY['mild','medium','medium-full','full']::text[]),
    ('product_availability_enum', ARRAY['available','limited','call','unavailable']::text[]),
    ('event_status_enum', ARRAY['draft','published','cancelled']::text[]),
    ('product_status_enum', ARRAY['draft','published','archived']::text[]),
    ('registration_status_enum', ARRAY['registered','cancelled','waitlisted']::text[]),
    ('hold_status_enum', ARRAY['pending','confirmed','ready','picked_up','cancelled','expired']::text[]),
    ('member_role_enum', ARRAY['customer','manager','admin','owner']::text[])
),
enum_actual AS (
  SELECT
    n.nspname,
    t.typname,
    array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
  FROM pg_type t
  JOIN pg_namespace n ON n.oid = t.typnamespace
  LEFT JOIN pg_enum e ON e.enumtypid = t.oid
  WHERE n.nspname = 'public'
  GROUP BY n.nspname, t.typname
),
enum_checks AS (
  SELECT
    'enum:' || expected.type_name AS check_name,
    actual.typname IS NOT NULL AND actual.labels = expected.expected_labels AS passed,
    COALESCE(array_to_string(actual.labels, ', '), 'missing') AS details
  FROM required_enums expected
  LEFT JOIN enum_actual actual ON actual.typname = expected.type_name
),
required_rls_tables(table_name) AS (
  VALUES
    ('brands'),
    ('products'),
    ('product_images'),
    ('events'),
    ('event_registrations'),
    ('hold_requests'),
    ('profiles'),
    ('members'),
    ('site_settings'),
    ('audit_logs')
),
rls_checks AS (
  SELECT
    'rls:' || expected.table_name AS check_name,
    COALESCE(c.relrowsecurity, false) AS passed,
    CASE WHEN COALESCE(c.relrowsecurity, false) THEN 'RLS enabled' ELSE 'RLS disabled or table missing' END AS details
  FROM required_rls_tables expected
  LEFT JOIN pg_class c ON c.oid = to_regclass('public.' || expected.table_name)
),
required_constraints(table_name, constraint_name, constraint_type) AS (
  VALUES
    ('brands', 'brands_pkey', 'p'),
    ('products', 'products_pkey', 'p'),
    ('products', 'products_slug_unique', 'u'),
    ('products', 'products_brand_fk', 'f'),
    ('products', 'products_price_cents_check', 'c'),
    ('product_images', 'product_images_pkey', 'p'),
    ('product_images', 'product_images_product_fk', 'f'),
    ('events', 'events_pkey', 'p'),
    ('events', 'events_slug_unique', 'u'),
    ('events', 'events_capacity_check', 'c'),
    ('events', 'events_seats_reserved_check', 'c'),
    ('event_registrations', 'event_registrations_pkey', 'p'),
    ('event_registrations', 'event_registrations_event_fk', 'f'),
    ('event_registrations', 'event_registrations_seats_check', 'c'),
    ('hold_requests', 'hold_requests_pkey', 'p'),
    ('hold_requests', 'hold_requests_product_fk', 'f'),
    ('hold_requests', 'hold_requests_quantity_check', 'c'),
    ('profiles', 'profiles_pkey', 'p'),
    ('members', 'members_pkey', 'p'),
    ('site_settings', 'site_settings_pkey', 'p'),
    ('audit_logs', 'audit_logs_pkey', 'p')
),
constraint_checks AS (
  SELECT
    'constraint:' || expected.table_name || '.' || expected.constraint_name AS check_name,
    constraint_row.oid IS NOT NULL AND constraint_row.contype = expected.constraint_type AS passed,
    CASE
      WHEN constraint_row.oid IS NULL THEN 'missing'
      ELSE 'present; type=' || constraint_row.contype::text || '; definition=' || pg_get_constraintdef(constraint_row.oid)
    END AS details
  FROM required_constraints expected
  LEFT JOIN pg_namespace n ON n.nspname = 'public'
  LEFT JOIN pg_class table_row ON table_row.relnamespace = n.oid AND table_row.relname = expected.table_name
  LEFT JOIN pg_constraint constraint_row
    ON constraint_row.conrelid = table_row.oid
   AND constraint_row.conname = expected.constraint_name
),
required_unique_indexes(table_name, index_name) AS (
  VALUES
    ('brands', 'brands_name_idx'),
    ('brands', 'brands_slug_idx')
),
unique_index_checks AS (
  SELECT
    'unique_index:' || expected.table_name || '.' || expected.index_name AS check_name,
    COALESCE(index_row.indisunique, false) AS passed,
    CASE WHEN COALESCE(index_row.indisunique, false) THEN 'unique index present' ELSE 'missing unique index' END AS details
  FROM required_unique_indexes expected
  LEFT JOIN pg_class table_row ON table_row.oid = to_regclass('public.' || expected.table_name)
  LEFT JOIN pg_index index_row
    ON index_row.indrelid = table_row.oid
   AND index_row.indexrelid = to_regclass('public.' || expected.index_name)
),
profile_policy AS (
  SELECT
    p.oid,
    p.polcmd,
    p.polroles,
    pg_get_expr(p.polqual, p.polrelid) AS using_expression
  FROM pg_policy p
  WHERE p.polrelid = to_regclass('public.profiles')
    AND p.polname = 'profiles_select_own'
),
profile_policy_check AS (
  SELECT
    'policy:profiles_select_own' AS check_name,
    EXISTS (
      SELECT 1
      FROM profile_policy p
      WHERE p.polcmd = 'r'
        AND p.polroles = ARRAY[to_regrole('authenticated')::oid]
        AND p.using_expression ~* 'auth[.]uid.*=[[:space:]]*id([[:space:]]|[)]|$)'
    ) AS passed,
    COALESCE(
      (SELECT 'command=' || polcmd::text || '; roles=' || polroles::text || '; using=' || using_expression
       FROM profile_policy LIMIT 1),
      'missing'
    ) AS details
),
profile_write_policy_check AS (
  SELECT
    'policy:profiles_no_client_writes' AS check_name,
    NOT EXISTS (
      SELECT 1
      FROM pg_policy p
      WHERE p.polrelid = to_regclass('public.profiles')
        AND p.polcmd IN ('a', 'w', 'd', '*')
        AND (
          0 = ANY(p.polroles)
          OR to_regrole('anon')::oid = ANY(p.polroles)
          OR to_regrole('authenticated')::oid = ANY(p.polroles)
        )
    ) AS passed,
    'no INSERT, UPDATE, DELETE, or ALL policy for PUBLIC/anon/authenticated' AS details
),
public_read_policies(policy_name, table_name) AS (
  VALUES
    ('brands_public_select_non_deleted', 'brands'),
    ('products_public_select_published', 'products'),
    ('product_images_public_select_on_published_product', 'product_images'),
    ('events_public_select_published', 'events')
),
public_read_policy_checks AS (
  SELECT
    'policy:' || expected.policy_name AS check_name,
    EXISTS (
      SELECT 1
      FROM pg_policy p
      WHERE p.polrelid = to_regclass('public.' || expected.table_name)
        AND p.polname = expected.policy_name
        AND p.polcmd = 'r'
        AND cardinality(p.polroles) = 2
        AND to_regrole('anon')::oid = ANY(p.polroles)
        AND to_regrole('authenticated')::oid = ANY(p.polroles)
    ) AS passed,
    COALESCE(
      (
        SELECT 'roles=' || p.polroles::text || '; using=' || pg_get_expr(p.polqual, p.polrelid)
        FROM pg_policy p
        WHERE p.polrelid = to_regclass('public.' || expected.table_name)
          AND p.polname = expected.policy_name
        LIMIT 1
      ),
      'missing'
    ) AS details
  FROM public_read_policies expected
),
required_functions(function_name, function_signature) AS (
  VALUES
    ('create_hold_request', 'public.create_hold_request(uuid,text,text,text,integer,text,text)'),
    ('create_event_registration', 'public.create_event_registration(uuid,text,text,text,integer)')
),
resolved_functions AS (
  SELECT
    expected.function_name,
    expected.function_signature,
    to_regprocedure(expected.function_signature) AS function_oid
  FROM required_functions expected
),
function_checks AS (
  SELECT
    'rpc:' || f.function_name || ':exists' AS check_name,
    f.function_oid IS NOT NULL AS passed,
    COALESCE(f.function_oid::text, 'missing') AS details
  FROM resolved_functions f

  UNION ALL

  SELECT
    'rpc:' || f.function_name || ':owner',
    p.oid IS NOT NULL
      AND owner_role.rolname NOT IN ('anon', 'authenticated', 'service_role'),
    COALESCE(owner_role.rolname, 'missing function or owner')
      || '; review that this is the trusted migration/administrator role'
  FROM resolved_functions f
  LEFT JOIN pg_proc p ON p.oid = f.function_oid
  LEFT JOIN pg_roles owner_role ON owner_role.oid = p.proowner

  UNION ALL

  SELECT
    'rpc:' || f.function_name || ':security_definer',
    COALESCE(p.prosecdef, false),
    CASE WHEN COALESCE(p.prosecdef, false) THEN 'SECURITY DEFINER' ELSE 'not SECURITY DEFINER or missing' END
  FROM resolved_functions f
  LEFT JOIN pg_proc p ON p.oid = f.function_oid

  UNION ALL

  SELECT
    'rpc:' || f.function_name || ':search_path',
    COALESCE(array_to_string(p.proconfig, ',') ~ '(^|,)search_path=""($|,)', false),
    COALESCE(array_to_string(p.proconfig, ','), 'no function configuration')
  FROM resolved_functions f
  LEFT JOIN pg_proc p ON p.oid = f.function_oid

  UNION ALL

  SELECT
    'rpc:' || f.function_name || ':execute_privileges',
    p.oid IS NOT NULL
      AND has_function_privilege('service_role', p.oid, 'EXECUTE')
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
      AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE')
      AND NOT EXISTS (
        SELECT 1
        FROM aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
        WHERE acl.grantee = 0
          AND acl.privilege_type = 'EXECUTE'
      ),
    CASE
      WHEN p.oid IS NULL THEN 'missing function'
      ELSE 'service_role=' || has_function_privilege('service_role', p.oid, 'EXECUTE')::text
        || '; anon=' || has_function_privilege('anon', p.oid, 'EXECUTE')::text
        || '; authenticated=' || has_function_privilege('authenticated', p.oid, 'EXECUTE')::text
        || '; PUBLIC=' || (EXISTS (
          SELECT 1
          FROM aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
          WHERE acl.grantee = 0
            AND acl.privilege_type = 'EXECUTE'
        ))::text
    END
  FROM resolved_functions f
  LEFT JOIN pg_proc p ON p.oid = f.function_oid
),
checks AS (
  SELECT * FROM table_checks
  UNION ALL SELECT * FROM enum_checks
  UNION ALL SELECT * FROM rls_checks
  UNION ALL SELECT * FROM constraint_checks
  UNION ALL SELECT * FROM unique_index_checks
  UNION ALL SELECT * FROM profile_policy_check
  UNION ALL SELECT * FROM profile_write_policy_check
  UNION ALL SELECT * FROM public_read_policy_checks
  UNION ALL SELECT * FROM function_checks
)
SELECT
  CASE WHEN passed THEN 'PASS' ELSE 'FAIL' END AS result,
  check_name,
  details
FROM checks
ORDER BY passed, check_name;
