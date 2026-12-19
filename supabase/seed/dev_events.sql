-- dev_events.sql
-- Development-only seed for events using sample fixtures

INSERT INTO events (id, slug, title, short_description, start_at, location, metadata, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000001001','tasting-1','Cigar Tasting Night','An evening of fine smoke and conversation', '2026-09-01T19:00:00Z','Prince Optimo', jsonb_build_object('time','7:00 PM','age21plus', true), now(), now()),
  ('00000000-0000-0000-0000-000000001002','past-event','Past Event','A previous event used to demo past state','2025-12-01T18:00:00Z','Prince Optimo', jsonb_build_object('time','6:00 PM','isPast', true), now(), now()),
  ('00000000-0000-0000-0000-000000001003','full-event','Sold Out Event','A sold out special release tasting','2026-10-15T20:00:00Z','Prince Optimo', jsonb_build_object('time','8:00 PM'), now(), now())
ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, title = EXCLUDED.title, short_description = EXCLUDED.short_description, start_at = EXCLUDED.start_at, location = EXCLUDED.location, metadata = EXCLUDED.metadata, updated_at = now();
