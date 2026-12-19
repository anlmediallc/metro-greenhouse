# Admin write readiness (Phase 8D)

Status: admin write handlers are **prepared but disabled and unwired**. `ADMIN_WRITES_ENABLED` remains `false` in `lib/admin/actions.ts`. Public hold/RSVP submissions are now separately blocked when the configured project is the approved staging project; this does not change production behavior.

## Security audit

| Area | State | Gap |
| --- | --- | --- |
| Authentication | Sign-in, refresh, sign-out, reset implemented (7G–7I). Every admin page calls `guardAdminPage()`. | — |
| Authorization | `requireAdmin` admits owner/admin/manager. `ADMIN_PERMISSIONS` restricts catalog writes to owner/admin. | Page access and write permission are separate checks; both are enforced server-side. |
| RLS | P007/P008 are prepared migration files, reported applied to staging by the owner in an earlier Phase 8D note. | That report is not independently verified. The Phase 8E audit did not contact Supabase; current staging state is unknown. Real-row reads and writes remain untested. |
| `ADMIN_WRITES_ENABLED` | Hard-coded constant, not an env var. | Enabling needs a reviewed code change. |
| Validation | Zod schemas run on the server in `runAdminAction`. | Product `brand_id` was not checked as a UUID; fixed in `productWriteSchema`. |
| CSRF | Origin must match `Host` (or `ADMIN_ALLOWED_ORIGINS`); `X-Forwarded-Host` ignored. Previously only sign-in routes used it. | Now a first step in the write pipeline (`verifyOrigin`). No per-request token; relies on Origin and SameSite cookies. |
| Audit logging | Prepared P010 defines database triggers and redaction for eight tables. | P010 application and resulting database state are not independently verified. The migration intends the API roles to be unable to insert audit rows, so an audit failure aborts the write. |
| Rate limiting | None persistent. `MemoryRateLimiter` is per process only. | No backend available. Write handlers have no throttle. |
| CSP | `frame-ancestors`, `base-uri`, `form-action`, `object-src` only. | No `script-src`/`style-src` (Next.js inline scripts). |
| Staging-only | `scripts/checkStagingEnv.mjs` checks env files; `stagingEnvironmentProblem` guards prepared admin writers. Public hold/RSVP routes additionally return 403 for the approved staging Supabase project by default. | The public-route guard is a hard-coded block, not an environment-variable switch. It does not independently verify live database state. |

## Prepared infrastructure

- `lib/admin/actions.ts`: `runAdminAction` order is now origin → authorize → role → validate → write switch → staging check → write. New result codes: `csrf_failed`, `not_staging`, `duplicate_slug`. A Postgres `23505` from the writer becomes a `slug` field error; other errors stay generic.
- `lib/admin/writeHandlers.ts`: `createAdminWriteHandlers` gives create/update for brands, products and events. Updates take `{ id, values }` with a UUID id. Writers use the signed-in user's anon-key client, so RLS still applies. No service-role key anywhere. Nothing imports this module.
- `lib/admin/writeGuards.ts`: `STAGING_PROJECT_REF` and `stagingEnvironmentProblem` (every configured Supabase URL must be the staging project; messages never include values).
- `lib/admin/timezone.ts`: business-timezone conversion.

## Event timezone

Recommended business timezone: **America/New_York** (needs owner confirmation; change `BUSINESS_TIMEZONE`).

- Database: UTC `timestamptz`. Existing records are not changed.
- Forms show and accept wall-clock times in the business timezone; handlers convert to UTC on write.
- Lists show e.g. `2026-07-04 18:00 EDT`.
- A time that does not exist (spring-forward gap) is rejected. In the repeated autumn hour the earlier instant is used.
- Public pages (`lib/eventDisplay.ts`) were not reviewed or changed in this phase.

## Steps before enabling staging writes

1. Owner confirms the business timezone.
2. Have an authorized owner reconcile migration history, run the read-only `supabase/verification` scripts on the isolated staging project, and record the results. Earlier notes report only P007/P008 applied; P006/P009/P010 are prepared but not independently verified.
3. Insert synthetic staging rows and confirm real-row RLS reads for owner, admin and manager.
4. Add a server action/route layer that calls the handlers with `headers()`, `requireAdmin(cookies())` and the user's session client. Confirm `ADMIN_ALLOWED_ORIGINS` is set.
5. Add a persistent rate limit (needs a backend such as a database table or Redis).
6. Confirm audit rows are produced by P010 for each table, and that a failing audit aborts the change.
7. Flip `ADMIN_WRITES_ENABLED` in a reviewed change, deploy to staging only, test writes with synthetic records, then re-disable or keep behind a staging-only build.
8. Enable the form Save buttons and wire results (field errors, duplicate slug) into the UI.
