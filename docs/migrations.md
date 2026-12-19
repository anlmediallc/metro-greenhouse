# Supabase migrations

All schema changes are under `supabase/migrations/`. Apply the migrations in numeric order to a fresh, isolated development or test project:

1. `0001_init_schema.sql` — enums, core tables, indexes, and triggers.
2. `0002_rls_minimal.sql` — public read policies for published catalog content and RLS on protected tables.
3. `0003_product_status_enum.sql` — product status conversion and published-product policy.
4. `0004_hold_rsvp_rpc.sql` — transactional hold and event registration RPCs, executable only by `service_role`.
5. `0005_add_owner_role.sql` — adds the owner profile role.
6. `0006_profiles_select_own.sql` — allows authenticated users to read only their own profile.

Apply each migration exactly once, in order, using a migration runner or SQL editor connected to the intended non-production project. Verify the project identity before applying any SQL. Do not apply these migrations or development seeds to production as part of test setup.

`0001_init_schema.sql` contains `ALTER TABLE ... ADD CONSTRAINT` statements and is not designed to be replayed over an existing schema. Use a fresh disposable database for migration validation. These migrations have not been executed against a live database as part of this change.

## Security properties

- Profile RLS grants authenticated `SELECT` only when `auth.uid()` matches the row ID. No client insert/update/delete policy is defined.
- Profile creation and elevated role assignment must be performed only through a trusted administrative process. Never allow a user-controlled signup flow to choose a role.
- Hold/RSVP RPC functions use a fixed empty `search_path`, schema-qualified application tables, and have `EXECUTE` revoked from `PUBLIC`, `anon`, and `authenticated`; only `service_role` is granted execution.
- The application invokes these RPCs through server-only code. Never expose the service-role key to browser code.

## Validation and rollback

Run the offline SQL invariant tests with `npm test -- tests/migrations/security.spec.ts`. They check migration source text and security invariants; they do not parse or execute SQL. After applying the migrations to a disposable Supabase project, use the read-only catalog checks in `supabase/verification/verify_migrations.sql`. The complete test procedure and matrix are in [supabase-isolated-test-plan.md](./supabase-isolated-test-plan.md).

Validate actual syntax, policies, grants, and behavior against a disposable PostgreSQL/Supabase project before integration testing. The initial schema is not easily reversible; use a disposable project or a database backup for rollback.
