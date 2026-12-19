# Staging admin authentication: findings, launch procedure and fixes (Phase 7F)

Status: preparation only. Nothing has been launched, no live auth behavior changed, `ADMIN_WRITES_ENABLED` is still `false`.

## 1. How admin auth works today

| Piece | File | Behavior |
|---|---|---|
| Sign-in | `app/admin/signin/auth/route.ts` | Uses the anon client `signInWithPassword`, sets `sb-access-token` and `sb-refresh-token` cookies (HttpOnly, Secure, SameSite=Lax). |
| Session check | `lib/auth/server.ts` | `getCurrentProfile` verifies the access token with `auth.getUser(token)` (server-side), then loads the `profiles` row. 401/403 means no session; other errors throw. |
| Role check | `requireAdmin` | Allows `owner`, `admin`, `manager`. Anything else is 403. |
| Page guard | `lib/admin/guard.ts` | `guardAdminPage()` runs on every admin page. 401 redirects to `/admin/signin`, 403 redirects to `/`. |
| Actions | `lib/admin/actions.ts`, `serverActions.ts` | authorize, permission, validate, write switch, writer. No writer is wired and the switch is `false`. |
| Sign-out | `app/admin/signout/route.ts` | Clears both cookies. |

The access token is verified with Supabase on each request, so a forged cookie fails. The role is read from `profiles` under the user's own JWT (RLS `profiles_select_own`), so it cannot be spoofed from the browser.

## 2. Running against staging without touching `.env.local`

Next.js gives real process environment variables precedence over `.env.local`. `scripts/startStaging.mjs` therefore:
1. runs the offline staging check (`evaluateStagingEnv`) and refuses to start on any problem;
2. loads `.env.staging.local` into the **child process only**;
3. starts `next dev -p 3001` with `NEXT_DIST_DIR=.next-staging`;
4. prints no values.

It also refuses to start until `next.config.js` supports `NEXT_DIST_DIR` (see fix S1), so it can never share the live dev server's `.next`.

### Launch procedure (owner, when approved)
1. `node scripts/checkStagingEnv.mjs` must print PASS.
2. Approve fix S1 (one line in `next.config.js`: `distDir: process.env.NEXT_DIST_DIR || '.next'`). Restarting the existing dev server is not required for staging, but the config edit will make it recompile.
3. Stop any other process on port 3001, then run `node scripts/startStaging.mjs`.
4. Open `http://localhost:3001/admin/signin`; sign in with the staging owner account.
5. Check: owner sees all admin pages; an unauthenticated browser is redirected to sign-in; a `customer` test account is redirected to `/`; every save button is disabled.
6. Press Ctrl+C to stop. Public pages on staging are empty-state only; do not submit holds or RSVPs.

Caution: `NEXT_PUBLIC_*` values are compiled into the staging server's browser bundle. They are the staging anon key only, which is safe by design. The service-role key stays server-only and must never get a `NEXT_PUBLIC_` prefix.

## 3. Authentication vulnerabilities and planned fixes (not yet applied)

| # | Issue | Risk | Planned fix |
|---|---|---|---|
| S1 | No separate build dir for a second server | Corrupting the live `.next` | `distDir` from `NEXT_DIST_DIR`. |
| S2 | Sign-in returns raw Supabase error text | Account enumeration and info leak | Return one generic message; log details server-side. |
| S3 | No rate limit or lockout on sign-in | Password guessing | Rate limit by IP and email; rely on Supabase Auth limits meanwhile. |
| S4 | Sign-in does not check role | Customers get a valid admin-cookie session (still blocked by guards) | Check `requireAdmin` after sign-in and reject non-staff. |
| S5 | Cookies always `Secure`, no `Max-Age` | Cookies are dropped on `http://localhost`, so local sign-in fails; session-lifetime unclear | `Secure` only in production; add `Max-Age` equal to token expiry. This is required to test on localhost. |
| S6 | Refresh token cookie is stored but never used | Longer exposure than needed; sessions end after about 1 hour | **DONE (7H)** `/admin/session/refresh/` rotates tokens and re-checks the role. |
| S7 | Sign-out only clears cookies | Token stays valid until expiry | **DONE (7H)** Sign-out revokes the session at Supabase (`scope=local`); a Sign out button is in the admin sidebar. |
| S8 | No CSRF/Origin check on POST routes | Cross-site sign-out or sign-in attempts | Verify the `Origin`/`Host` header; SameSite=Lax helps but is not enough. |
| S9 | No `/admin/forgot-password` page | Dead link on the sign-in page | **DONE (7H)** Forgot/reset flow with generic responses and an origin allowlist. |
| S10 | No `middleware.ts`, no security headers | Defense in depth | Add headers (CSP, frame-ancestors, nosniff) and a cheap cookie-presence redirect, keeping page-level guards as the real check. |
| S11 | `/dev/ui-showcase` is public | Information exposure | Block in production builds. |
| S12 | Guard failures other than 401/403 throw | Error page for outages | Show a generic admin error page. |

S5 is the blocker for the first staging sign-in test over `http://localhost`. S2 to S4 should land before any real use. These change live sign-in behavior, so they await approval.

## 4. Test coverage added

`tests/admin/staging_auth.spec.ts` (synthetic credentials only):
- owner, admin and manager are allowed; customer and unknown roles get 403;
- missing token, invalid session or missing profile get 401; an empty role list never grants access;
- every server action and permission/role combination never calls a writer while writes are disabled;
- unauthenticated and forbidden callers are rejected before validation;
- no code under `lib/admin`, `components/admin` or `app/admin` calls a Supabase mutation, RPC or Storage;
- the launcher validates the env first, uses its own port and build dir, and never prints keys.

## Phase 7H: session security and password recovery

- Expired access cookie + refresh cookie: the guard redirects to `/admin/session/refresh/`, which refreshes, re-verifies the owner/admin/manager role, then sets new HttpOnly cookies. Any failure clears cookies and returns to sign-in.
- Sign-out (POST, same-origin only) loads the session into a throwaway client and calls the public `auth.signOut({ scope: 'local' })`, then always clears cookies.
- Forgot password (`/admin/forgot-password`): same response whether or not the account exists. The reset link origin must be same-origin AND on the allowlist (localhost outside production, plus `ADMIN_ALLOWED_ORIGINS`). If it is not approved, no email is requested.
- Reset (`/admin/reset-password`): viewing the page does not consume the token. The POST verifies the token, sets a password of 12-128 characters, revokes all sessions (`global`), and issues no session cookies.

### Manual configuration required (owner, Supabase dashboard; not changed automatically)

1. Authentication > URL Configuration: set Site URL (staging: `http://localhost:3001`) and add Redirect URL `http://localhost:3001/admin/reset-password/`.
2. Authentication > Email Templates > Reset Password: link must be `{{ .SiteURL }}/admin/reset-password/?token_hash={{ .TokenHash }}&type=recovery`.
3. Configure SMTP and email rate limits (the built-in mailer is heavily limited).
4. Review JWT expiry and refresh-token reuse interval.
5. Production hosting: set `ADMIN_ALLOWED_ORIGINS` (https origins, comma-separated). Without it, reset emails are not sent in production.
### Phase 7H.1 corrections

- Revocation uses the public `auth.signOut({ scope })` (after `setSession`/`refreshSession` on a non-persisting anon client). The `auth.admin` namespace is no longer used. No service-role key is involved anywhere. Reset uses `verifyOtp` then `updateUser` then `signOut({ scope: 'global' })` on the same client. If global revocation fails the user is told, not shown success.
- Origin check ignores `X-Forwarded-Host`. Origin must match the `Host` header, or be listed in `ADMIN_ALLOWED_ORIGINS` (set this only if a proxy rewrites Host). Plain-http origins are rejected in production.
- Refresh: concurrent requests in one server process share a single refresh per token; transient failures (network, 5xx, 429) keep cookies; only a 4xx rejection clears them. The refresh route accepts only same-origin or direct navigations (`Sec-Fetch-Site`).
- Limitation: sign-out with only an access cookie (no refresh cookie) cannot revoke server-side with the public API; cookies are still cleared.
## Phase 7I: password recovery compatibility

**Finding: the default Supabase recovery email does not work with our reset page.**
The default template links to `{{ .ConfirmationURL }}`, which goes to Supabase's own `/verify` endpoint. With the default (implicit) flow Supabase then redirects to our `redirectTo` with the session in the URL **fragment** (`#access_token=...&type=recovery`). Browsers never send fragments to the server, and our page needs `?token_hash=...&type=recovery`. Result: our page shows "invalid or has expired" (it never consumes anything), and the user cannot reset. The default link also gets consumed by email link scanners, which is why we use the `token_hash` form.

**Safe fix, no paid SMTP:** edit the template text only (Authentication > Email Templates > Reset Password, free on every plan). Replace the button link with:

```
<a href="{{ .SiteURL }}/admin/reset-password/?token_hash={{ .TokenHash }}&type=recovery">Reset password</a>
```

Checklist (manual, dashboard):
1. Site URL must equal the origin you open the app on (staging: `http://localhost:3001`), because the link uses `{{ .SiteURL }}`.
2. Redirect URLs must include `http://localhost:3001/admin/reset-password/` (the request sends it as `redirectTo`; Supabase ignores `redirectTo` values not on this list).
3. The built-in mailer is for testing only: it is heavily rate limited (a few emails per hour) and, on current plans, only delivers to addresses of your Supabase organisation team members. For staging that is enough for the owner account. For production use a free-tier SMTP provider (for example Resend, Brevo or a Gmail/Workspace app password) under Authentication > SMTP Settings. No paid plan is required to try this.
4. If an email never arrives, the user still sees the generic confirmation (deliberate, to avoid revealing which emails are staff). The server now logs a status-only warning ("Password reset email request failed", with the HTTP status and no address); check the dev-server console and Supabase Auth logs.

Rejected alternative: reading the `#access_token` fragment in client JavaScript and calling `setSession`/`updateUser` from the browser. It would put session tokens into page scripts and add a client-side Supabase dependency, so the template change is preferred.

## Phase 7I: authentication UI

`/admin/signin/`, `/admin/forgot-password/` and `/admin/reset-password/` share `components/admin/AuthUi.tsx` (black page, burgundy top accent, cream type, gold buttons, 44px+ touch targets, single column on mobile). Each field has a visible label, `autocomplete`, `aria-invalid`/`aria-describedby` error text, and status/alert regions. Behaviour and endpoints are unchanged.