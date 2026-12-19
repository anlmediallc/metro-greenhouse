# Staging readiness (Phase 7C)

Phase 7C preparation status is historical. Later Phase 8D notes report that an owner applied P007/P008, while this repository contains no independent database verification. The Phase 8E audit did not contact Supabase. The current staging state is unknown until an authorized owner runs the read-only checks; no SQL was executed and no database or environment settings were changed in Phase 8F.

- Staging project: `prince-optimo-staging`, ref `pwggudotwyjykqsrsslh`.
- Production (`prince-optimo-dev`) has a different ref. This was compared offline without printing it, and `tests/admin/staging_readiness.spec.ts` re-checks it.

## 1. Environment setup
`.env.staging.local` already exists, is git-ignored (`.env.*`), and is **not loaded by Next.js automatically**, so it cannot change what the running dev server talks to. It contains the staging URL (not a secret) and two empty key slots.

Obtain these from the **staging** dashboard (project `pwggudotwyjykqsrsslh`), Project Settings > API (or API Keys):

| Variable | Dashboard source | Notes |
|---|---|---|
| `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Already filled in; must end in `pwggudotwyjykqsrsslh.supabase.co`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key | Public by design, still staging-specific. |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key | Server only. Never in browser code or chat. Do not paste it anywhere except the local file. |

Do not paste any key into chat, commits or docs. Do not copy anything from `.env.local`.

Check the file offline (prints pass/fail only, never values):
`node scripts/checkStagingEnv.mjs`
It fails if a key is missing, the URL is not the staging ref, a key matches production, a key belongs to another project, or the anon and service-role keys are swapped.

Other staging dashboard settings (Authentication > URL Configuration and Providers):
- Site URL and redirect URLs: staging host only (for example `http://localhost:3000`).
- Disable "Allow new users to sign up".
- Minimum password length 12; leaked-password protection if your plan has it.
- SMTP: configure before testing password recovery.
- Do not enable any OAuth provider.

Using staging later: stop the dev server, keep a copy of `.env.local`, point the app at staging deliberately (for example by temporarily using the staging values), then restore. Do this only in a later approved phase. The local hold/RSVP write guard stays on.

## 2. Migration order and dependencies
| Step | File | Depends on | Notes | Recorded status |
|---|---|---|---|---|
| 1 | `0001_init_schema.sql` | extensions pgcrypto, pg_trgm, btree_gin | Fresh DB only. Not replay-safe: do not rerun on a partial schema. | Earlier baseline; current staging state not independently verified. |
| 2 | `0002_rls_minimal.sql` | 0001 | Enables RLS and public read policies. | Earlier baseline; current staging state not independently verified. |
| 3 | `0003_product_status_enum.sql` | 0001, 0002 | Drops and recreates the dependent policies. | Earlier baseline; current staging state not independently verified. |
| 4 | `0004_hold_rsvp_rpc.sql` | 0001 | Definer RPCs, `service_role` execute only. | Earlier baseline; current staging state not independently verified. |
| 5 | `0005_add_owner_role.sql` | 0001 | Run **on its own**, then let it commit before later files. | Earlier baseline; current staging state not independently verified. |
| 6 | `0006_profiles_select_own.sql` | 0001 | Self-row read of `profiles`. | Earlier baseline; current staging state not independently verified. |
| - | `verify_migrations.sql` | 1-6 | Read-only; every row must be PASS. | Prepared; no current PASS result recorded. |
| 7 | `P006_baseline_table_grants.sql` | 1-6 | New. See problem 1 below. | Prepared in `proposed-staging`; no application report or independent verification recorded. |
| 8 | `P007` | 5, 6 | `is_staff()` and `is_admin()`, staff read policies. | Reported applied by owner in Phase 8D; not independently verified. |
| 9 | `P008` | P007 | Write policies; no delete. | Reported applied by owner in Phase 8D; not independently verified. |
| 10 | `P009` | P007 | Storage bucket and policies. | Prepared in `proposed-staging`; no application report or independent verification recorded. |
| 11 | `P010` | P007 | Audit triggers on 8 tables (PII-redacted). | Prepared in `proposed-staging`; no application report or independent verification recorded. |
| - | `verify_staging_admin.sql` | P006-P010 | Read-only; every row must be PASS. | Hardened in Phase 8F; not executed. |

“Prepared” describes source files only. “Reported applied” records an owner statement, not evidence from the database. “Independently verified” requires a recorded read-only verification result; none is currently recorded for staging.

## 3. Possible SQL compatibility problems
1. **Missing table grants (likely).** 0001-0006 create RLS policies but never `GRANT` table privileges. Newer Supabase projects may not auto-grant them, so public reads and the profile lookup would fail with `42501`. The production project hit the same problem. `P006` adds the minimum grants. Check with the checklist below before assuming it is needed.
2. **`ALTER TYPE ... ADD VALUE` (0005).** Cannot use the new value in the same transaction. Run 0005 alone. Later files only compare roles as text, so they do not need the value in the same transaction.
3. **Storage policies (P009).** Creating policies on `storage.objects` needs sufficient privilege. If the SQL editor reports "must be owner of table objects", create the four policies from Storage > Policies in the dashboard with the same expressions.
4. **Extensions.** Supabase may install `pg_trgm` and `btree_gin` into the `public` schema from the editor. That works; the advisor may suggest the `extensions` schema. Not blocking.
5. **0001 timestamp-trigger loop** uses `pg_tables`; it only affects the tables it lists. Fine on a fresh database.
6. **Audit rows for `site_settings`.** Its key is text, not a uuid, so `record_id` is NULL there. Intended.
7. **Audit and customer data.** P010 redacts audit rows through an allowlist (`audit_redact`): holds and RSVPs log only ids, status, quantity/seats and timestamps; no name, email, phone or notes. Unknown tables log only `id`.
8. **`auth.jwt()` and `auth.uid()`** are called with a fixed empty `search_path` and are schema-qualified, which Supabase supports.
9. **Seed files** in `supabase/seed` insert sample brands, products and events. Use them on staging only if you want fixtures. Never on production.

## 4. Safe verification checklist
Stop at the first failure. Do not skip steps. Do not rerun 0001 over a partial schema; if it fails, create a fresh staging project after diagnosing.

1. In the dashboard header, confirm the project name `prince-optimo-staging` and the ref `pwggudotwyjykqsrsslh` in the URL before opening the SQL editor.
2. Run 0001, then confirm success. Repeat for 0002-0006, one file per run.
3. Run `supabase/verification/verify_migrations.sql`. Expect all PASS.
4. Before P006, optional grant probe in the SQL editor: `SELECT has_table_privilege('anon','public.products','SELECT');`. A `false` confirms P006 is needed.
5. Review and run P006, then P007, P008, P009, P010, one at a time.
6. Run `supabase/verification/verify_staging_admin.sql`. Expect all PASS.
7. Create the first owner (see `docs/staging-setup.md`) and a customer test user.
8. Manual behaviour checks: customer is redirected from `/admin`; manager cannot write catalog content; anonymous requests cannot read `hold_requests`, `profiles`, `audit_logs`; public pages show only published rows.
9. Run `node scripts/checkStagingEnv.mjs` before any app run against staging. The public hold/RSVP API routes now also return 403 for the approved staging project while their staging-write guard remains disabled; production URLs retain their existing behavior.

## 5. Security concerns
1. Applying anything to `prince-optimo-dev` by mistake. Mitigated by the separate env file, the ref check script and the header check in step 1.
2. (Fixed in 7D) Audit rows are redacted by allowlist. Remaining: `audit_logs` has no retention or immutability trigger; it relies on REVOKE.
3. (Fixed in 7D) Every staff role can update only `status` on holds and RSVPs (column-level grant). Known limit: cancelling an RSVP does not release seats. Role changes by end-user JWTs are blocked by the `guard_profile_role` trigger.
4. The sign-in route still lacks rate limiting, a role check and generic errors (`docs/admin-security-review.md`). Fix before inviting real staff.
5. `ADMIN_WRITES_ENABLED` remains `false`; no admin write path exists.
6. Public bucket: anything uploaded to `product-images` is world-readable. Upload only content meant for the website.
