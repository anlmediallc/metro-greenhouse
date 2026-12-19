# Staging setup guide: `prince-optimo-staging`

**Status: proposal. Nothing here has been run.** The Supabase project `prince-optimo-dev` is the LIVE PRODUCTION database. Do not use it for any step below.

## 1. Create the staging project (owner, manual)
1. In the Supabase dashboard, create a NEW project named `prince-optimo-staging`. Use a different database password from production and store it in your password manager.
2. Confirm the project reference (the subdomain in its URL) differs from the production one before continuing.
3. From Project Settings, note the URL, anon key and service-role key. Never paste these into chat, commits or docs.

## 2. Local environment switch
Keep production credentials out of the working copy used for admin development.
1. Copy `.env.local` to a safe place, then create a separate staging file (for example `.env.staging.local`, which `.gitignore` must cover) holding the four staging values with the same variable names.
2. Only point the dev server at staging deliberately. The local hold/RSVP write guard stays on.
3. Before every run, check the URL host in the staging file is the staging project.

## 3. Apply migrations to staging only
In the staging SQL editor, run one file at a time and confirm success after each:
1. `supabase/migrations/0001` to `0006` (see `docs/supabase-isolated-test-plan.md`).
2. Run `supabase/verification/verify_migrations.sql`; every check must PASS.
3. Review, then apply in order: `supabase/proposed-staging/P006` (baseline grants, see `docs/staging-readiness.md`), `P007` (roles and read policies), `P008` (write policies), `P009` (product-image Storage), `P010` (audit logging). Then run `supabase/verification/verify_staging_admin.sql`.

The `P0xx` files are deliberately outside `supabase/migrations/` so no tool applies them by accident. After staging passes review, renumber them as `0007` onward for production, and only with a backup.

## 4. Create the first admin (manual, never through the app)
1. In staging Authentication, create a user with a strong, unique password. Enable MFA if available.
2. In the SQL editor, set that user's role: `INSERT INTO public.profiles (id, display_name, role) VALUES ('<auth user id>', 'Owner', 'owner') ON CONFLICT (id) DO UPDATE SET role = 'owner';`
3. Create a second user with the `customer` role to confirm it is refused.

## 5. Authentication settings
- Set the Site URL and redirect URLs to the staging host only.
- Disable public sign-ups. Admins are created by invitation.
- Set a minimum password length of 12 and turn on leaked-password protection if available.
- Configure SMTP before enabling password recovery.

## 6. Verification checklist on staging
- A customer-role user is redirected away from every `/admin` page.
- An anonymous request cannot read `hold_requests`, `event_registrations`, `profiles`, `audit_logs`.
- A manager cannot insert or update products, brands or events, but can update hold status.
- An admin edit creates an `audit_logs` row with the actor.
- Uploads accept JPEG, PNG and WebP up to 5 MB and reject other types.
- Public product pages still show only published, non-deleted products.

## 7. Enabling writes (a future phase, not this one)
`ADMIN_WRITES_ENABLED` in `lib/admin/actions.ts` is a hard-coded `false`. Enabling it requires a reviewed code change, a configured writer, and approval after the checklist above passes.

## Manual owner steps summary
Create the project, supply staging credentials locally, apply and review the SQL, create the first owner, configure Auth settings, then approve the next phase.
