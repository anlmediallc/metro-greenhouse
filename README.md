# Metro Greenhouse website

This is the Metro Greenhouse Next.js 14 App Router application. The project root is the folder containing `package.json`, `next.config.js`, and `netlify.toml`. Do not deploy the separate project under `design reference/`.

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

## Netlify deployment preparation

The existing `netlify.toml` sets the build command to `npm run build`. Netlify supports this App Router application through its automatically detected Next.js adapter. Keep the framework set to Next.js, use the repository root as the base directory, and use `npm run build` as the build command.

Leave the publish directory to Netlify's Next.js framework detection. If the interface requires an explicit value, use `.next`; do not use `out` or run a static export because the application uses Next.js route handlers and server-rendered features. The `netlify:prepare` script is not the deployment build command.

Connect a Git provider and start a deployment only after approval. Do not copy `.env` files into Netlify or source control. Add only client-approved environment variables through Netlify's environment-variable settings, and keep server-only credentials out of browser-exposed `NEXT_PUBLIC_*` variables.

## Current site behavior

The public site uses METRO GREENHOUSE branding and identifies PRIMAFELLA LLC as client-provided information. The proposed Ridgewood address and unconfirmed business details remain clearly marked as pending. The site is suitable for pre-inspection review as an informational, non-transactional website; sample products and prices remain illustrative and not for sale.

The age gate, New York cannabis warnings, and HOPEline remain in the shared public layout. Ordering, payments, delivery, promotions, and live Dutchie integration are disabled. Keep these safeguards and pending labels in place when applying inspector feedback. Do not modify Supabase databases, write permissions, or production infrastructure as part of website preparation.
