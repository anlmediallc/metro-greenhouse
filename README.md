# Metro Greenhouse website

This is the Metro Greenhouse Next.js 14 App Router application. The project root is the folder containing `package.json`, `next.config.js`, and `netlify.toml`. Do not deploy the separate project under `design reference/`.

The live pre-inspection informational site is [metro-greenhouse.netlify.app](https://metro-greenhouse.netlify.app/). Its production source is the `main` branch of [anlmediallc/metro-greenhouse](https://github.com/anlmediallc/metro-greenhouse).

## Local development and checks

From the project root:

```text
npm ci
npm run dev
```

Before preparing a release, run:

```text
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## GitHub-to-Netlify updates

Make and review changes locally, run the checks above, and obtain approval before committing or pushing. After approval, commit the reviewed changes and push to `main`. With the existing GitHub-to-Netlify production integration enabled, a push to `main` can trigger a production build and deployment. Check the Netlify deploy status and verify the live routes after it completes; do not assume that a push was deployed successfully.

The existing `netlify.toml` sets the build command to `npm run build`. Netlify supports this App Router application through its automatically detected Next.js adapter. Keep the framework set to Next.js, use the repository root as the base directory, and use `npm run build` as the build command.

Leave the publish directory to Netlify's Next.js framework detection. If the interface requires an explicit value, use `.next`; do not use `out` or run a static export because the application uses Next.js route handlers and server-rendered features. The `netlify:prepare` script is not the deployment build command.

Do not copy `.env` files into Netlify or source control. Add only client-approved environment variables through Netlify's environment-variable settings, and keep server-only credentials out of browser-exposed `NEXT_PUBLIC_*` variables.

## Current site behavior

The public site uses METRO GREENHOUSE branding and identifies PRIMAFELLA LLC as client-provided information. The proposed Ridgewood address and unconfirmed business details remain clearly marked as pending. The site is suitable for pre-inspection review as an informational, non-transactional website; sample products and prices remain illustrative and not for sale.

The age gate, New York cannabis warnings, and HOPEline remain in the shared public layout. Ordering, payments, delivery, promotions, and live Dutchie integration are disabled. Keep these safeguards and pending labels in place when applying inspector feedback. Do not modify Supabase databases, write permissions, or production infrastructure as part of website preparation.

Track inspector feedback and verification in [docs/inspection-feedback.md](docs/inspection-feedback.md), which also documents Netlify access restriction steps. The age gate and `noindex, nofollow` directives are not authentication. Public submission blocks and indexing directives take effect only when this revision is deployed. Confirm access changes with the project owner before changing Netlify settings.
