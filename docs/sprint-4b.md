Sprint 4B — Hold & RSVP backend

Overview

This doc describes the server-side workflows implemented in Sprint 4B: transactional hold requests and event RSVPs, validation, rate limiting, duplicate prevention, and how to run tests.

APIs

- POST /api/holds
- POST /api/rsvps

Request/Response format

All endpoints accept JSON and return:

Success:
{
  "success": true,
  "message": "optional",
  "data": {...}
}

Failure:
{
  "success": false,
  "error": "short_error_code",
  "code": "machine_code",
  "fieldErrors": {...}
}

Validation

Shared Zod schemas live in `lib/schemas/hold.ts` and `lib/schemas/rsvp.ts`. The same schemas are used client- and server-side; server-side validation is authoritative.

Services

- `lib/services/HoldService.ts`
- `lib/services/RSVPService.ts`

Both services validate input, rate-limit, run checks (existence/published/not deleted/not full), prevent duplicates, and insert records. They return typed results and log significant events.

Rate limiting

A simple `MemoryRateLimiter` exists in `lib/rateLimiter.ts`. It's an in-memory sliding-window counter with an interface that can be swapped for a Redis-backed implementation later.

Transactions & limitations

Supabase client does not yet support multi-statement transactions via the JS client in this repo. Current implementation performs checks and single-row inserts in sequence. To make this fully transactional, replace the write path with a Postgres function (RPC) or use a dedicated DB connection to run transactions.

Testing

Basic unit tests were added as a starting point; a real test harness should mock `getSupabaseServer()` to simulate DB responses.

Logging

A minimal logger `lib/logger.ts` redacts emails, phone numbers and notes to avoid logging PII.

Next steps

- Swap MemoryRateLimiter for Redis/Upstash in production.
- Implement RPC for true DB transactions and seat reservations.
- Build Admin UI and auth in Sprint 4C/D.

*** End of doc
