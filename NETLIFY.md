# Netlify deployment

The application root is the directory containing `package.json`, `next.config.js`, and `netlify.toml`. Connect that repository root to a Netlify site and select the Next.js framework. Do not select the separate `design reference/` project.

The root `netlify.toml` sets the build command to `npm run build`. Let Netlify's Next.js framework detection configure the publish output; if an explicit publish directory is required, use `.next`. Do not use `out`, a static Netlify Drop upload, or `output: 'export'`: the app includes App Router server-rendered pages and API route handlers.

Netlify's current Next.js adapter supports App Router, server-side rendering, route handlers, redirects, and API routes. Let Netlify manage the adapter version rather than pinning an older plugin.

The application references these Supabase variables for the existing integration:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Only configure already-approved values in Netlify's secure environment settings when deployment is approved. Never expose `SUPABASE_SERVICE_ROLE_KEY` through a `NEXT_PUBLIC_` variable or commit credentials. Do not alter database settings or enable either write switch: `ADMIN_WRITES_ENABLED` and `STAGING_PUBLIC_WRITES_ENABLED` remain hard-coded false.
