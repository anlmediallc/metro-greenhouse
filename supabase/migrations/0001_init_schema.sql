-- 0001_init_schema.sql
-- Initial schema for Sprint 4A: enums and core tables
-- This migration is intended for development and staging use. Review before running in production.

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Enums
DO $$ BEGIN
  CREATE TYPE product_strength_enum AS ENUM ('mild','medium','medium-full','full');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  CREATE TYPE product_availability_enum AS ENUM ('available','limited','call','unavailable');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  CREATE TYPE event_status_enum AS ENUM ('draft','published','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  -- Dedicated product status enum for products (avoid reusing event_status_enum)
  CREATE TYPE product_status_enum AS ENUM ('draft','published','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  CREATE TYPE registration_status_enum AS ENUM ('registered','cancelled','waitlisted');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  CREATE TYPE hold_status_enum AS ENUM ('pending','confirmed','ready','picked_up','cancelled','expired');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

DO $$ BEGIN
  CREATE TYPE member_role_enum AS ENUM ('customer','manager','admin');
EXCEPTION WHEN duplicate_object THEN NULL; END$$;

-- Reusable updated_at trigger function
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Brands table
CREATE TABLE IF NOT EXISTS brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  description text NULL,
  logo_path text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS brands_name_idx ON brands(lower(name));
CREATE UNIQUE INDEX IF NOT EXISTS brands_slug_idx ON brands(slug);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  brand_id uuid NULL,
  name text NOT NULL,
  short_description text NULL,
  description text NULL,
  origin text NULL,
  strength product_strength_enum NULL,
  size text NULL,
  price_cents integer NULL CHECK (price_cents IS NULL OR price_cents >= 0),
  call_for_price boolean NOT NULL DEFAULT false,
  availability product_availability_enum NOT NULL DEFAULT 'available',
  is_new boolean NOT NULL DEFAULT false,
  staff_pick boolean NOT NULL DEFAULT false,
  limited_release boolean NOT NULL DEFAULT false,
  status product_status_enum NOT NULL DEFAULT 'draft',
  metadata jsonb NULL,
  search_vector tsvector NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CONSTRAINT products_slug_unique UNIQUE (slug)
);
DO $$ BEGIN
  ALTER TABLE products ADD CONSTRAINT products_brand_fk FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END$$;
-- GIN index for full-text search
CREATE INDEX IF NOT EXISTS products_search_gin_idx ON products USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS products_brand_idx ON products (brand_id);
CREATE INDEX IF NOT EXISTS products_availability_idx ON products (availability);
CREATE INDEX IF NOT EXISTS products_is_new_idx ON products (is_new);

-- Product images
CREATE TABLE IF NOT EXISTS product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  storage_path text NOT NULL,
  alt_text text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  metadata jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
  ALTER TABLE product_images ADD CONSTRAINT product_images_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END$$;
CREATE INDEX IF NOT EXISTS product_images_product_idx ON product_images (product_id, sort_order);

-- Events
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  short_description text NULL,
  description text NULL,
  image_path text NULL,
  image_alt text NULL,
  start_at timestamptz NULL,
  end_at timestamptz NULL,
  location text NULL,
  capacity integer NULL CHECK (capacity IS NULL OR capacity >= 0),
  seats_reserved integer NOT NULL DEFAULT 0 CHECK (seats_reserved >= 0),
  is_full boolean NOT NULL DEFAULT false,
  status event_status_enum NOT NULL DEFAULT 'published',
  age_21_plus boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  metadata jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  CONSTRAINT events_slug_unique UNIQUE (slug)
);
CREATE INDEX IF NOT EXISTS events_start_at_idx ON events (start_at);
CREATE INDEX IF NOT EXISTS events_status_idx ON events (status);

-- Event registrations
CREATE TABLE IF NOT EXISTS event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  user_id uuid NULL,
  name text NULL,
  email text NOT NULL,
  phone text NULL,
  seats integer NOT NULL CHECK (seats > 0),
  status registration_status_enum NOT NULL DEFAULT 'registered',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
  ALTER TABLE event_registrations ADD CONSTRAINT event_registrations_event_fk FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END$$;
CREATE INDEX IF NOT EXISTS event_registrations_event_idx ON event_registrations (event_id);
CREATE INDEX IF NOT EXISTS event_registrations_email_idx ON event_registrations (lower(email));

-- Hold requests
CREATE TABLE IF NOT EXISTS hold_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NULL,
  user_id uuid NULL,
  name text NULL,
  email text NOT NULL,
  phone text NULL,
  quantity integer NOT NULL CHECK (quantity > 0) DEFAULT 1,
  preferred_pickup_window text NULL,
  notes text NULL,
  status hold_status_enum NOT NULL DEFAULT 'pending',
  requested_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
DO $$ BEGIN
  ALTER TABLE hold_requests ADD CONSTRAINT hold_requests_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END$$;
CREATE INDEX IF NOT EXISTS hold_requests_product_idx ON hold_requests (product_id);
CREATE INDEX IF NOT EXISTS hold_requests_status_idx ON hold_requests (status);
CREATE INDEX IF NOT EXISTS hold_requests_requested_idx ON hold_requests (requested_at);

-- Profiles (match Supabase auth user id)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY,
  display_name text NULL,
  phone text NULL,
  role member_role_enum NOT NULL DEFAULT 'customer',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Members (marketing-related)
CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL,
  email text NOT NULL,
  phone text NULL,
  preferred_strength product_strength_enum NULL,
  favorite_brands jsonb NULL,
  email_consent boolean NOT NULL DEFAULT false,
  sms_consent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS members_email_idx ON members (lower(email));

-- Site settings (key/value)
CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NULL,
  actor_email text NULL,
  action text NOT NULL,
  table_name text NOT NULL,
  record_id uuid NULL,
  changes jsonb NULL,
  ip_address inet NULL,
  user_agent text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Attach trigger to update updated_at on change for main tables
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN (
    'brands','products','product_images','events','event_registrations','hold_requests','profiles','members','site_settings'
  )
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trigger_set_timestamp ON %I;', t.tablename);
    EXECUTE format('CREATE TRIGGER trigger_set_timestamp BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();', t.tablename);
  END LOOP;
END$$;

-- Populate search_vector for products via trigger
CREATE OR REPLACE FUNCTION products_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', coalesce(NEW.name,'') || ' ' || coalesce(NEW.short_description,''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_search_vector ON products;
CREATE TRIGGER trg_products_search_vector BEFORE INSERT OR UPDATE ON products FOR EACH ROW EXECUTE FUNCTION products_search_vector_update();
