import 'server-only';
import { cookies } from 'next/headers';
import { createSupabaseClientForRequest } from '../auth/server';
import type {
  AdminBrand,
  AdminCounts,
  AdminEvent,
  AdminHold,
  AdminProduct,
  AdminReadSource,
  AdminResult,
  AdminRsvp,
} from './types';

export const ADMIN_DATA_UNAVAILABLE_MESSAGE =
  'Admin data access is not connected. Admin read policies and an approved staging Supabase project are required before live records are shown here.';

export const ADMIN_READ_FAILED_MESSAGE =
  'The database read failed, so no records can be shown. This is not the same as having no records. Check the Supabase connection and that the admin read policies and grants are applied.';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_LIMIT = 500;

// Explicit column lists keep search_vector and other internals out of the admin pages.
const PRODUCT_COLUMNS =
  'id,slug,brand_id,name,short_description,description,origin,strength,size,price_cents,call_for_price,availability,is_new,staff_pick,limited_release,status,metadata,created_at,updated_at,deleted_at';
const BRAND_COLUMNS = 'id,name,slug,description,logo_path,created_at,updated_at,deleted_at';
const EVENT_COLUMNS =
  'id,slug,title,short_description,description,image_path,image_alt,start_at,end_at,location,capacity,seats_reserved,is_full,status,age_21_plus,featured,metadata,created_at,updated_at,deleted_at';
const HOLD_COLUMNS =
  'id,product_id,name,email,phone,quantity,preferred_pickup_window,notes,status,requested_at,expires_at';
const RSVP_COLUMNS = 'id,event_id,name,email,phone,seats,status,created_at';

function unavailable<T>(): Promise<AdminResult<T>> {
  return Promise.resolve({ success: false, unavailable: true, message: ADMIN_DATA_UNAVAILABLE_MESSAGE });
}

// Used when no database client can be created at all.
export const disconnectedAdminSource: AdminReadSource = {
  getCounts: () => unavailable(),
  listProducts: () => unavailable(),
  getProduct: () => unavailable(),
  listBrands: () => unavailable(),
  getBrand: () => unavailable(),
  listEvents: () => unavailable(),
  getEvent: () => unavailable(),
  listHolds: () => unavailable(),
  listRsvps: () => unavailable(),
};

// Structural subset of the Supabase query builder so tests can pass a mock.
export interface ReadQuery extends PromiseLike<{ data: unknown; count?: number | null; error: { code?: string } | null }> {
  select(columns: string, options?: { count?: 'exact'; head?: boolean }): ReadQuery;
  is(column: string, value: null): ReadQuery;
  eq(column: string, value: string): ReadQuery;
  order(column: string, options?: { ascending?: boolean }): ReadQuery;
  limit(count: number): ReadQuery;
  maybeSingle(): ReadQuery;
}
export interface ReadClient {
  from(table: string): ReadQuery;
}

type Outcome<T> = { data: T; count?: number | null; error: { code?: string } | null };

function failed<T>(error: { code?: string } | null): AdminResult<T> {
  // Only the Postgres error code is surfaced; never the message, URL, keys or tokens.
  const code = error?.code ? ` (code ${String(error.code).replace(/[^A-Za-z0-9]/g, '')})` : '';
  return { success: false, unavailable: false, message: `${ADMIN_READ_FAILED_MESSAGE}${code}` };
}

/** Read-only source. It only issues SELECT queries through the signed-in user's client, so RLS decides access. */
export function createAdminReadSource(getClient: () => Promise<ReadClient>): AdminReadSource {
  async function run<T>(query: (c: ReadClient) => PromiseLike<Outcome<unknown>>, map: (data: unknown) => T): Promise<AdminResult<T>> {
    let outcome: Outcome<unknown>;
    try {
      outcome = await query(await getClient());
    } catch {
      return failed(null);
    }
    if (outcome.error) return failed(outcome.error);
    return { success: true, data: map(outcome.data) };
  }

  const rows = <T>(d: unknown) => ((d as T[] | null) ?? []) as T[];

  async function count(c: ReadClient, table: string, live: boolean) {
    let q = c.from(table).select('id', { count: 'exact', head: true });
    if (live) q = q.is('deleted_at', null);
    return q;
  }

  return {
    async getCounts() {
      try {
        const c = await getClient();
        const results = await Promise.all([
          count(c, 'products', true),
          count(c, 'brands', true),
          count(c, 'events', true),
          count(c, 'hold_requests', false),
          count(c, 'event_registrations', false),
        ]);
        const bad = results.find((r) => r.error || typeof r.count !== 'number');
        if (bad) return failed<AdminCounts>(bad.error);
        const [products, brands, events, holds, rsvps] = results.map((r) => r.count as number);
        return { success: true, data: { products, brands, events, holds, rsvps } };
      } catch {
        return failed<AdminCounts>(null);
      }
    },

    listProducts: () =>
      run(
        (c) =>
          c
            .from('products')
            .select(`${PRODUCT_COLUMNS},brands(name),product_images(id,product_id,storage_path,alt_text,sort_order,metadata,created_at,updated_at)`)
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .limit(LIST_LIMIT),
        (d) => rows<Record<string, unknown>>(d).map(mapProduct),
      ),

    getProduct: (id) =>
      !UUID.test(id)
        ? Promise.resolve({ success: true, data: null })
        : run(
            (c) =>
              c
                .from('products')
                .select(`${PRODUCT_COLUMNS},brands(name),product_images(id,product_id,storage_path,alt_text,sort_order,metadata,created_at,updated_at)`)
                .eq('id', id)
                .is('deleted_at', null)
                .maybeSingle(),
            (d) => (d ? mapProduct(d as Record<string, unknown>) : null),
          ),

    listBrands: () =>
      run(
        (c) => c.from('brands').select(BRAND_COLUMNS).is('deleted_at', null).order('name', { ascending: true }).limit(LIST_LIMIT),
        (d) => rows<AdminBrand>(d),
      ),

    getBrand: (id) =>
      !UUID.test(id)
        ? Promise.resolve({ success: true, data: null })
        : run((c) => c.from('brands').select(BRAND_COLUMNS).eq('id', id).is('deleted_at', null).maybeSingle(), (d) => (d as AdminBrand | null) ?? null),

    listEvents: () =>
      run(
        (c) => c.from('events').select(EVENT_COLUMNS).is('deleted_at', null).order('start_at', { ascending: false }).limit(LIST_LIMIT),
        (d) => rows<AdminEvent>(d),
      ),

    getEvent: (id) =>
      !UUID.test(id)
        ? Promise.resolve({ success: true, data: null })
        : run((c) => c.from('events').select(EVENT_COLUMNS).eq('id', id).is('deleted_at', null).maybeSingle(), (d) => (d as AdminEvent | null) ?? null),

    listHolds: () =>
      run(
        (c) => c.from('hold_requests').select(`${HOLD_COLUMNS},products(name)`).order('requested_at', { ascending: false }).limit(LIST_LIMIT),
        (d) =>
          rows<Record<string, unknown>>(d).map((r) => {
            const { products, ...rest } = r;
            return { ...rest, product_name: (products as { name?: string } | null)?.name ?? null } as unknown as AdminHold;
          }),
      ),

    listRsvps: () =>
      run(
        (c) => c.from('event_registrations').select(`${RSVP_COLUMNS},events(title)`).order('created_at', { ascending: false }).limit(LIST_LIMIT),
        (d) =>
          rows<Record<string, unknown>>(d).map((r) => {
            const { events, ...rest } = r;
            return { ...rest, event_title: (events as { title?: string } | null)?.title ?? null } as unknown as AdminRsvp;
          }),
      ),
  };
}

function mapProduct(r: Record<string, unknown>): AdminProduct {
  const { brands, product_images, ...rest } = r;
  return {
    ...rest,
    brand_name: (brands as { name?: string } | null)?.name ?? null,
    images: (product_images as AdminProduct['images']) ?? [],
  } as unknown as AdminProduct;
}

// Reads use the signed-in user's own session token with the anon key (never the service-role key),
// so Row Level Security decides what each staff role can see.
export function getAdminSource(): AdminReadSource {
  return createAdminReadSource(async () => (await createSupabaseClientForRequest(cookies())) as unknown as ReadClient);
}
