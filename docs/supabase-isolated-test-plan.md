# Isolated Supabase migration and integration test plan

This procedure is for a new, disposable development/test project only. Do not use a production project, production credentials, or production data. Do not run these steps until the migration files have been reviewed and approved for that test project.

## Migration order and dependencies

Apply one file at a time, in numeric order, using the Supabase SQL editor or a migration runner connected to the verified isolated project:

1. **`0001_init_schema.sql`** — requires PostgreSQL privileges to install `pgcrypto`, `pg_trgm`, and `btree_gin` if not already available. Creates enums and core tables, foreign keys, indexes, and triggers. It assumes a fresh schema: some `ALTER TABLE ... ADD CONSTRAINT` statements are not replay-safe.
2. **`0002_rls_minimal.sql`** — expects Supabase roles `anon` and `authenticated` and the tables from 0001. Enables RLS, allows public reads of non-deleted brands and published products/events, and protects private tables.
3. **`0003_product_status_enum.sql`** — expects `products.status` and `product_status_enum`. It drops the published-product and dependent product-image policies before altering the column, then recreates them. It converts legacy `cancelled` to `archived`, `published` to `published`, and other values to `draft`.
4. **`0004_hold_rsvp_rpc.sql`** — expects product/event/hold/registration tables and Supabase roles `PUBLIC`, `anon`, `authenticated`, and `service_role`. Creates transactional `SECURITY DEFINER` functions with an empty `search_path`, schema-qualified application table names, and `EXECUTE` granted only to `service_role`.
5. **`0005_add_owner_role.sql`** — expects `member_role_enum` from 0001; adds `owner`.
6. **`0006_profiles_select_own.sql`** — expects the Supabase `authenticated` role and `auth.uid()` helper. Enables profile RLS and adds only a self-row `SELECT` policy.

After each file, confirm the SQL editor reports success before proceeding. If any migration fails, stop. Do not skip a migration or rerun 0001 over a partially created schema; use a fresh disposable project after diagnosing the failure.

## Read-only migration verification

After all six migrations finish, open `supabase/verification/verify_migrations.sql` in the SQL editor and run it against that same isolated project. The script uses catalog `SELECT` queries only; it does not modify schema, data, or privileges.

Expected results:

- Every check returns `PASS`.
- Enum checks list the expected labels, including `owner`.
- Each core table has RLS enabled and expected primary, unique, foreign-key, and check constraints exist.
- `profiles_select_own` is a SELECT policy for `authenticated` with a predicate referencing `auth.uid()` and `id`; there are no client insert/update/delete/all policies.
- Both RPCs exist, are `SECURITY DEFINER`, have `search_path=""`, are executable by `service_role`, and are not executable by `PUBLIC`, `anon`, or `authenticated`.
- Review the reported RPC owner manually. It must be the trusted migration/database administrator expected for the project—not `anon`, `authenticated`, an application user, or a runtime service account. A `PASS` owner row only rules out the named runtime roles; it cannot determine whether an arbitrary custom role is trustworthy.

Any `FAIL`, missing row, unexpected owner, or SQL error is a stop condition. Do not proceed to API tests until the discrepancy is understood and corrected through a reviewed migration.

## Disposable test setup

1. Create a fresh Supabase project with a clear non-production name. Confirm its project URL and dashboard before setting anything up.
2. Configure local app environment privately for that project only:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

   The first two are browser-readable and must be constrained by RLS. Keep the service-role key server-only and out of browser bundles. Use no production credentials. This repository ignores `.env` and `.env.*`; do not commit environment files.
3. Apply migrations 0001–0006 and run the read-only verification script as described above.
4. Create separate test Auth users using the Supabase dashboard or another trusted admin mechanism: one dedicated admin, one ordinary customer, and one additional ordinary account for cross-profile access checks.
5. Provision matching `profiles` rows using each Auth user’s ID through an approved trusted administrative process. Assign `admin` only to the dedicated admin account. Do not allow test users or signup input to write or choose profile roles. The migrations do not create profiles automatically.
6. Add disposable published product/event fixtures. Ensure the product is holdable and the event has known capacity. Keep these fixtures separate from any real inventory or events.
7. Use HTTPS for browser sign-in testing because the sign-in route sets `Secure` cookies. Use only the configured test project, and clean up the disposable users and fixtures or destroy the project afterward.

## End-to-end test matrix

Run app/API tests only after the SQL verification checks pass. API paths below are intended for local app execution configured to the isolated project. Do not paste the service-role key into browser tools or use it to simulate a client.

| Area | Test | Expected result | Failure condition |
|---|---|---|---|
| Admin login | Submit valid dedicated admin credentials through `/admin/signin` | Successful sign-in; HttpOnly session cookies set; `/admin` loads | Sign-in fails with known test credentials or cookies are not stored over the configured HTTPS test origin |
| Admin authorization | Open `/admin` with the admin session | Admin dashboard renders after server-side profile lookup | Redirect to sign-in or lookup/profile error |
| Anonymous authorization | Open `/admin` with no cookies | Redirect to `/admin/signin` | Dashboard content is returned |
| Customer authorization | Open `/admin` with the customer session | Rejected and redirected away from admin | Dashboard renders or admin data is returned |
| Invalid/expired session | Replace/remove test access token or use an expired test session, then open `/admin` | Treated as unauthenticated; redirect to sign-in | Dashboard renders or an internal error/secret is exposed |
| Profile RLS | As each authenticated user, request profile rows through the anon-key client carrying that user’s access token | Own profile readable; another user’s profile is not returned | A user can read another user’s profile |
| Role assignment | Attempt profile insert/update or role change using the ordinary authenticated client | Denied by RLS; no role elevation | Customer can insert/update a profile or promote a role |
| Sign-out | Call the app’s existing sign-out path, then request `/admin` | Session cookies cleared; next admin request redirects to sign-in | Cookies remain usable or protected content still renders |
| Hold success | Submit a valid request to `POST /api/holds` using a published, holdable disposable product | `201`; one hold record created in test project | Wrong status, duplicate unintended row, or write reaches another project |
| Hold invalid/unavailable | Submit invalid fields, unknown product ID, unpublished/deleted product, and unavailable product | Validation failure or mapped `4xx`; no record created | Request succeeds or returns a misleading success response |
| Hold duplicate/rate limit | Repeat a pending hold for the same fixture/product/email; then test rate limiting | Duplicate rejected; local limit eventually returns `429` | Duplicate pending request succeeds or limiter never engages (limit is per app process) |
| RSVP success | Submit valid registration to `POST /api/rsvps` for a published event with capacity | `201`; one registration; reserved seat count increments | Wrong event/project changes or count does not match seats |
| RSVP duplicate/full | Repeat same email/event, request more seats than remain, and test a full event | Duplicate and capacity attempts rejected with mapped `4xx`; no overbooking | Duplicate accepted, event overbooked, or failed request changes seat count |

Use only disposable identity and contact data. Avoid sending actual email/SMS or external notifications; verify notification integrations are disabled or sandboxed before submitting requests. The website’s current hold and RSVP modals are preview-only, so these tests should call the API directly from a controlled local test client, not submit real customer requests.

## Remaining compatibility/security risks

- No SQL parser or disposable PostgreSQL instance has been used here. The verification script checks installed catalogs only after migration; it is not a parser or proof that fresh migration execution succeeds.
- `0001_init_schema.sql` is not replay-safe over partially applied schemas and extension availability/privileges can vary by Supabase project configuration.
- Profiles have no `auth.users` foreign key or automatic creation trigger; user and profile provisioning must be synchronized by a trusted administrator.
- The application’s hold/RSVP rate limiter is in-memory and is not shared across multiple app instances.
- The RPC owner must be reviewed manually as described above. Function privilege checks do not inspect every project-level grant, storage policy, or external integration.
