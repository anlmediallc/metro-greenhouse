-- 0004_hold_rsvp_rpc.sql
-- Create transactional RPC functions for creating hold requests and event registrations
-- These functions perform checks and inserts atomically server-side to avoid race conditions.

-- create function to create hold request atomically
  CREATE OR REPLACE FUNCTION public.create_hold_request(
    p_product_id uuid,
    p_name text,
    p_email text,
    p_phone text,
    p_quantity integer,
    p_pickup_window text,
    p_notes text
  ) RETURNS uuid AS $$
  DECLARE
    v_status text;
    v_deleted_at timestamptz;
    v_availability text;
    v_exists boolean;
    v_id uuid;
  BEGIN
    SELECT status, deleted_at, availability INTO v_status, v_deleted_at, v_availability FROM public.products WHERE id = p_product_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING MESSAGE = 'product_not_found';
    END IF;
    IF v_deleted_at IS NOT NULL THEN
      RAISE EXCEPTION USING MESSAGE = 'product_deleted';
    END IF;
    IF v_status <> 'published' THEN
      RAISE EXCEPTION USING MESSAGE = 'product_not_published';
    END IF;
    IF v_availability = 'unavailable' THEN
      RAISE EXCEPTION USING MESSAGE = 'product_unavailable';
    END IF;

    SELECT EXISTS(SELECT 1 FROM public.hold_requests WHERE product_id = p_product_id AND email = p_email AND status = 'pending') INTO v_exists;
    IF v_exists THEN
      RAISE EXCEPTION USING MESSAGE = 'duplicate_hold';
    END IF;

    INSERT INTO public.hold_requests(product_id, name, email, phone, quantity, preferred_pickup_window, notes, status, created_at, updated_at)
    VALUES (p_product_id, p_name, p_email, p_phone, COALESCE(p_quantity,1), p_pickup_window, p_notes, 'pending', now(), now())
    RETURNING id INTO v_id;

    RETURN v_id;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = '';

  -- create function to create event registration atomically
  CREATE OR REPLACE FUNCTION public.create_event_registration(
    p_event_id uuid,
    p_name text,
    p_email text,
    p_phone text,
    p_seats integer
  ) RETURNS uuid AS $$
  DECLARE
    v_status text;
    v_deleted_at timestamptz;
    v_is_full boolean;
    v_capacity integer;
    v_seats_reserved integer;
    v_exists boolean;
    v_id uuid;
  BEGIN
    SELECT status, deleted_at, is_full, capacity, seats_reserved INTO v_status, v_deleted_at, v_is_full, v_capacity, v_seats_reserved FROM public.events WHERE id = p_event_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING MESSAGE = 'event_not_found';
    END IF;
    IF v_deleted_at IS NOT NULL THEN
      RAISE EXCEPTION USING MESSAGE = 'event_deleted';
    END IF;
    IF v_status <> 'published' THEN
      RAISE EXCEPTION USING MESSAGE = 'event_not_published';
    END IF;
    IF v_is_full THEN
      RAISE EXCEPTION USING MESSAGE = 'event_full';
    END IF;

    SELECT EXISTS(SELECT 1 FROM public.event_registrations WHERE event_id = p_event_id AND email = p_email) INTO v_exists;
    IF v_exists THEN
      RAISE EXCEPTION USING MESSAGE = 'duplicate_rsvp';
    END IF;

    IF v_capacity IS NOT NULL THEN
      IF v_seats_reserved + COALESCE(p_seats,1) > v_capacity THEN
        RAISE EXCEPTION USING MESSAGE = 'not_enough_seats';
      END IF;
    END IF;

    INSERT INTO public.event_registrations(event_id, name, email, phone, seats, status, created_at, updated_at)
    VALUES (p_event_id, p_name, p_email, p_phone, COALESCE(p_seats,1), 'registered', now(), now())
    RETURNING id INTO v_id;

    -- Atomically increment seats_reserved and recompute is_full inside the same transaction
    IF v_capacity IS NOT NULL THEN
      UPDATE public.events
      SET seats_reserved = seats_reserved + COALESCE(p_seats,1)
      WHERE id = p_event_id;

      -- Re-fetch seats_reserved to compute is_full
      SELECT seats_reserved INTO v_seats_reserved FROM public.events WHERE id = p_event_id;
      IF v_seats_reserved >= v_capacity THEN
        UPDATE public.events SET is_full = true WHERE id = p_event_id;
      END IF;
    END IF;

    RETURN v_id;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = '';

REVOKE ALL ON FUNCTION public.create_hold_request(uuid, text, text, text, integer, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_hold_request(uuid, text, text, text, integer, text, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.create_event_registration(uuid, text, text, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_event_registration(uuid, text, text, text, integer)
  TO service_role;
