# Inspection feedback

The informational website is available for pre-inspection review at [metro-greenhouse.netlify.app](https://metro-greenhouse.netlify.app/). Inspection has not yet been passed. Do not represent the business, license, or proposed premises as verified or approved without supporting records.

## Feedback log

No inspector feedback has been recorded yet. Add one row per request; do not include private contact details or confidential documents in this repository.

| ID | Date received | Source or reference | Requirement or requested change | Status | Implementation | Verification and date |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | No feedback recorded | Awaiting feedback | — | — |

Suggested statuses: awaiting clarification, approved, in progress, ready for verification, verified, or deferred. Record the inspector's exact request and any official reference before deciding how to implement it.

## Current access and safeguards

- On 2026-12-20, anonymous access to the live homepage returned HTTP 200 without a Netlify password prompt. The 21+ gate is client-side confirmation, not authentication or a restriction against direct requests.
- The live site did not provide a `robots.txt`, and no `noindex` header was observed on the homepage on 2026-12-20 before this revision. Search-engine indexing has not been independently confirmed. This revision adds `noindex, nofollow` metadata and an `X-Robots-Tag` response header, effective when deployed. They are crawler directives, not access controls, and cannot guarantee removal from search results.
- Unauthenticated `/admin/` redirects to sign-in. Production design-preview and UI-showcase routes returned 404 during the live check. These observations do not verify all Netlify or Supabase access policies.
- Sample catalog data is illustrative and not for sale. The checkout preview has no order form or payment flow. Keep ordering, payments, delivery, promotions, and live Dutchie integration disabled.
- `ADMIN_WRITES_ENABLED` and `STAGING_PUBLIC_WRITES_ENABLED` are false. The latter is staging-specific, not a universal block on the legacy `/api/holds/` and `/api/rsvps/` handlers. This revision blocks both routes before reading requests or loading legacy services regardless of configuration; protection applies only when this revision is deployed. No live write request was sent during the 2026-12-20 pre-deployment assessment.

## Restricting inspection access in Netlify

The Netlify dashboard and plan have not been inspected. Only make access changes with owner approval; ensure the inspector can actually sign in or receive the password. Follow [Netlify's project visibility](https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/) and [password protection](https://docs.netlify.com/manage/security/secure-access-to-sites/password-protection/) documentation:

1. Open Netlify, select the `metro-greenhouse` project, then **Project configuration > General > Visitor access**.
2. On credit-based plans with **Project visibility**, choose **Edit visibility** and, if necessary, **Customize this project's visibility**. Select **Private** for Netlify-login access, or **Password** for a shared password when available. Choose **Production and previews**, not **Previews only**, and save.
3. On Enterprise, Open Source, or legacy plans showing **Password Protection**, choose **Configure Password Protection**, customize the project settings if needed, select basic password or team login protection, select **All deploys**, and save.
4. Arrange inspector access through the supported team/project invitation or share the password securely outside the repository. Credit-based Free and Personal plans do not support shared passwords and private projects are visible only to the team owner; Pro supports project/team invitations and password protection. Availability and permissions vary by plan.
5. In a separate private browser session, verify the live production URL and relevant preview URLs require authentication; then verify the inspector's authorized access. Check any alternate production or deploy URLs as well. Do not record passwords in this file or the repository.

## Verification for each approved change

Record the affected routes, desktop/tablet/mobile checks, age gate, warning and HOPEline checks, test/build results, and any unresolved issues. Obtain approval before committing, pushing, deploying, modifying databases or changing access settings.
