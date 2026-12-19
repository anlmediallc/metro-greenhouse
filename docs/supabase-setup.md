# Supabase setup for isolated testing

Use a dedicated local or non-production Supabase project only. Do not use production credentials, apply development seeds to production, or copy production data into a test project.

## Environment variables

Set these in an ignored local `.env.local` file or the equivalent private local environment:

- `NEXT_PUBLIC_SUPABASE_URL` — URL for the isolated project; browser-readable.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon/publishable key for that project; browser-readable and subject to RLS.
- `SUPABASE_URL` — the same isolated project URL, used by server code.
- `SUPABASE_SERVICE_ROLE_KEY` — service-role key for that isolated project; server-only and must never use a `NEXT_PUBLIC_` name.

The repository ignores `.env` and `.env.*`; do not commit local configuration. This project does not currently include an `.env.example`. No environment file is created by this setup guide.

## Isolated project steps

1. Create a fresh Supabase project explicitly designated for development or testing. Confirm its project name and URL before running SQL.
2. Set the four environment variables above using credentials from that project only. Keep the service-role key private.
3. Apply the migrations in order, exactly once, following [migrations.md](./migrations.md). Verify the migration history and resulting schema, RLS policies, and RPC grants.
4. Create dedicated test Auth users. For each test user, provision a `profiles` row with the same Auth user ID through a trusted administrative process. Use the default `customer` role for ordinary users; assign `admin`, `manager`, or `owner` only to a dedicated test account through a trusted administrator. The migrations intentionally provide no client write policy or self-service elevated-role path.
5. Optionally apply the development-only brand, product, and event seeds from `supabase/seed/` to this isolated project. Never apply them to production.
6. Exercise sign-in, own-profile reads, admin authorization and denial, sign-out, hold requests, and RSVPs with test accounts and disposable fixtures. Confirm all requests point to the isolated project.
7. Review and remove disposable test records/project after testing according to the project’s data-retention process.

## Important limitations

- Hold and RSVP routes use the server-only service-role client and transactional RPCs. RLS is not a substitute for reviewing RPC permissions; the RPC grants are restricted to `service_role`.
- The API's rate limiter is in-memory and does not provide a shared limit across multiple server instances.
- The migrations and SQL policy behavior must be validated against the target disposable PostgreSQL/Supabase version before relying on this integration. Offline tests inspect migration source but do not execute SQL.
- No live project was contacted, and these instructions do not authorize deployment or production database changes.
