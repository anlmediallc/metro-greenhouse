# Admin security review (Phase 7B)

Reviewed from source only. No database, SQL or credentials were used.

## What exists
| Area | Finding |
|---|---|
| Sign-in | `POST /admin/signin/auth` signs in with the anon client and sets `sb-access-token` and `sb-refresh-token` HttpOnly cookies. |
| Authorization | `requireAdmin` verifies the token with `auth.getUser`, reads the user's profile and allows `owner`, `admin`, `manager`. Every admin page calls it first via `guardAdminPage`. |
| RLS | Public read of published content only. Profiles: select own row (0006). No admin read or write policies yet. |
| Storage | No bucket, no policies. |
| Audit | `audit_logs` exists but is unused and unreadable. |

## Gaps and proposed fixes
| # | Severity | Gap | Proposed fix |
|---|---|---|---|
| 1 | High | No sign-in rate limit. | Reuse `lib/rateLimiter.ts` keyed by IP and email; use a shared store (not in-memory) in production. |
| 2 | High | Sign-in returns Supabase's raw error text, which can reveal account state. | Return one generic "Invalid email or password." |
| 3 | High | Sign-in does not verify the role, so any customer receives admin-named cookies. | Check the profile role at sign-in and refuse non-staff; the page guard still applies. |
| 4 | Medium | Cookies are always `Secure`, so sign-in can fail on `http://localhost`, and they have no `Max-Age`. | Set `Secure` only outside development; set `Max-Age` from the session's `expires_in`. |
| 5 | Medium | The refresh token is stored but never used, so sessions end abruptly. | Refresh on the server in a middleware or the guard, and rotate cookies. |
| 6 | Medium | Sign-out only clears cookies and does not revoke the session; nothing in the UI calls it. | Call `auth.admin`/`signOut` for the session and add a sign-out button that POSTs. |
| 7 | Medium | `/admin/forgot-password` is linked but missing (404). | Build it with a generic "if the account exists" message; needs SMTP on staging. |
| 8 | Medium | No CSRF defense on `POST /admin/signout` and future actions. | Rely on `SameSite=Lax` plus an `Origin` header check in every mutating route; Server Actions check origin already. |
| 9 | Medium | No `middleware.ts`; protection depends on each page calling the guard. | Keep the guard per page (tested) and add middleware as a second layer. |
| 10 | Low | `manager` equals `admin` for page access. | Permission map in `lib/admin/actions.ts` limits managers to request status updates; mirror it in RLS (P008). |
| 11 | Low | No security headers. | Add CSP, `X-Frame-Options`, `Referrer-Policy` in `next.config.js` in a later phase. |
| 12 | Low | `/dev/ui-showcase` is public. | Remove or guard it before launch. |

None of these were changed in this phase: authentication code is untouched.

## Architecture for future writes
`lib/admin/actions.ts` defines `runAdminAction`, which always runs in this order: server-side authorization, role permission check, zod validation, write switch, then the writer. `ADMIN_WRITES_ENABLED` is hard-coded `false`, and `lib/admin/serverActions.ts` wires no writer, so nothing can be saved.

## Proposed RLS design (see `supabase/proposed-staging`)
- `is_staff()` and `is_admin()` are `SECURITY DEFINER` helpers with an empty `search_path`, executable by `authenticated` only.
- Read: staff read all rows. Write: owner and admin on catalog content; staff may update request statuses.
- No DELETE policies and no client write path to `profiles`, so no self-promotion.
- Audit rows are written by a trigger; only owner and admin can read them.
- Storage: public bucket (object URLs work) but no anonymous listing policy; admin-only writes restricted to `products/<uuid>/<file>.(jpg|jpeg|png|webp)`; 5 MB and JPEG/PNG/WebP limits.
