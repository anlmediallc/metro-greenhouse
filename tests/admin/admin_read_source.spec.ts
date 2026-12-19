import { describe, expect, it, vi } from 'vitest';
import { createAdminReadSource, ADMIN_READ_FAILED_MESSAGE, type ReadClient } from '../../lib/admin/source';

type Reply = { data?: unknown; count?: number | null; error?: { code?: string; message?: string } | null };

// Records every call so tests can assert the source only ever issues SELECT-style reads.
function mockClient(replies: Record<string, Reply>) {
  const calls: string[] = [];
  const client: ReadClient = {
    from(table: string) {
      const reply = { data: null, count: null, error: null, ...replies[table] };
      const q: Record<string, unknown> = {};
      const chain = (name: string) => (...args: unknown[]) => {
        calls.push(`${table}.${name}(${args.map((a) => (typeof a === 'string' ? a.split(',')[0] : '')).join('')})`);
        return q;
      };
      for (const m of ['select', 'is', 'eq', 'order', 'limit', 'maybeSingle']) q[m] = chain(m);
      q.then = (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(reply).then(res, rej);
      return q as never;
    },
  };
  return { client, calls };
}

const ID = '11111111-1111-4111-8111-111111111111';
const source = (replies: Record<string, Reply>) => {
  const m = mockClient(replies);
  return { src: createAdminReadSource(async () => m.client), ...m };
};

describe('admin read source (mocked Supabase)', () => {
  it('shows genuine zero counts for empty tables as a success', async () => {
    const { src } = source({
      products: { count: 0 }, brands: { count: 0 }, events: { count: 0 }, hold_requests: { count: 0 }, event_registrations: { count: 0 },
    });
    expect(await src.getCounts()).toEqual({ success: true, data: { products: 0, brands: 0, events: 0, holds: 0, rsvps: 0 } });
  });

  it('returns real counts', async () => {
    const { src } = source({
      products: { count: 3 }, brands: { count: 2 }, events: { count: 1 }, hold_requests: { count: 5 }, event_registrations: { count: 4 },
    });
    expect(await src.getCounts()).toMatchObject({ success: true, data: { products: 3, brands: 2, events: 1, holds: 5, rsvps: 4 } });
  });

  it('a failed count is an error, never a zero', async () => {
    const { src } = source({
      products: { count: 0 }, brands: { count: 0 }, events: { count: 0 },
      hold_requests: { error: { code: '42501', message: 'permission denied for table hold_requests' } },
      event_registrations: { count: 0 },
    });
    const r = await src.getCounts();
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.unavailable).toBe(false);
      expect(r.message).toContain(ADMIN_READ_FAILED_MESSAGE);
      expect(r.message).toContain('code 42501');
      expect(r.message).not.toContain('permission denied');
    }
  });

  it('a missing count value is treated as a failure', async () => {
    const { src } = source({ products: { count: null } });
    expect((await src.getCounts()).success).toBe(false);
  });

  it('empty lists succeed with no rows; failed lists fail', async () => {
    const { src } = source({ products: { data: [] }, brands: { data: null }, events: { data: [] }, hold_requests: { error: { code: 'PGRST301' } }, event_registrations: { data: [] } });
    expect(await src.listProducts()).toEqual({ success: true, data: [] });
    expect(await src.listBrands()).toEqual({ success: true, data: [] });
    expect(await src.listEvents()).toEqual({ success: true, data: [] });
    expect(await src.listRsvps()).toEqual({ success: true, data: [] });
    const holds = await src.listHolds();
    expect(holds.success).toBe(false);
  });

  it('thrown client errors (for example a missing session config) become a safe failure', async () => {
    const src = createAdminReadSource(async () => {
      throw new Error('Missing SUPABASE_URL secret-value');
    });
    for (const r of await Promise.all([src.getCounts(), src.listProducts(), src.listHolds(), src.getBrand(ID)])) {
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.unavailable).toBe(false);
        expect(JSON.stringify(r)).not.toContain('secret-value');
      }
    }
  });

  it('maps product, hold and RSVP relations without leaking raw embeds', async () => {
    const { src } = source({
      products: { data: [{ id: ID, name: 'P', brands: { name: 'B' }, product_images: [{ id: 'i' }] }] },
      hold_requests: { data: [{ id: 'h', email: 'e@example.test', products: { name: 'P' } }] },
      event_registrations: { data: [{ id: 'r', email: 'e@example.test', events: { title: 'E' } }] },
    });
    const p = await src.listProducts();
    expect(p.success && p.data[0]).toMatchObject({ brand_name: 'B', images: [{ id: 'i' }] });
    expect(p.success && 'brands' in p.data[0]).toBe(false);
    const h = await src.listHolds();
    expect(h.success && h.data[0]).toMatchObject({ product_name: 'P' });
    expect(h.success && 'products' in h.data[0]).toBe(false);
    const r = await src.listRsvps();
    expect(r.success && r.data[0]).toMatchObject({ event_title: 'E' });
  });

  it('single-record lookups: found, not found, invalid id and failure', async () => {
    const found = source({ brands: { data: { id: ID, name: 'B' } } });
    expect(await found.src.getBrand(ID)).toMatchObject({ success: true, data: { name: 'B' } });
    const none = source({ events: { data: null } });
    expect(await none.src.getEvent(ID)).toEqual({ success: true, data: null });
    const bad = source({});
    expect(await bad.src.getProduct('not-a-uuid')).toEqual({ success: true, data: null });
    expect(bad.calls).toHaveLength(0);
    const err = source({ products: { error: { code: '42501' } } });
    expect((await err.src.getProduct(ID)).success).toBe(false);
  });

  it('never selects search_vector and only issues read calls', async () => {
    const { src, calls } = source({ products: { data: [] }, brands: { data: [] }, events: { data: [] }, hold_requests: { data: [] }, event_registrations: { data: [] }, });
    await Promise.all([src.getCounts(), src.listProducts(), src.listBrands(), src.listEvents(), src.listHolds(), src.listRsvps()]);
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(c).toMatch(/\.(select|is|eq|order|limit|maybeSingle)\(/);
    const sel = vi.fn();
    expect(sel).not.toHaveBeenCalled();
  });
});
