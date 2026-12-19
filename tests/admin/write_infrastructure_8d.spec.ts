import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';
import { createAdminWriteHandlers, eventToRow, productToRow } from '../../lib/admin/writeHandlers';
import { STAGING_PROJECT_REF, stagingEnvironmentProblem } from '../../lib/admin/writeGuards';
import { BUSINESS_TIMEZONE, formatBusinessDateTime, localInputToUtcIso, utcIsoToLocalInput } from '../../lib/admin/timezone';
import { eventWriteSchema, productWriteSchema } from '../../lib/admin/writeHandlers';

const root = path.resolve(__dirname, '../..');
const STAGING_URL = `https://${STAGING_PROJECT_REF}.supabase.co`;
const stagingEnv = { NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: STAGING_URL, SUPABASE_URL: STAGING_URL } as unknown as NodeJS.ProcessEnv;
const goodHeaders = { get: (n: string) => ({ origin: 'http://localhost:3001', host: 'localhost:3001' } as Record<string, string>)[n.toLowerCase()] ?? null };
const evilHeaders = { get: (n: string) => ({ origin: 'https://evil.example.test', host: 'localhost:3001' } as Record<string, string>)[n.toLowerCase()] ?? null };
const UUID = '11111111-1111-4111-8111-111111111111';

function mockClient(result: { data?: unknown; error?: unknown } = { data: { id: UUID }, error: null }) {
  const chain: Record<string, unknown> = {};
  const calls = { insert: vi.fn(), update: vi.fn() };
  chain.insert = (...a: unknown[]) => (calls.insert(...a), chain);
  chain.update = (...a: unknown[]) => (calls.update(...a), chain);
  chain.eq = () => chain;
  chain.is = () => chain;
  chain.select = () => chain;
  chain.single = async () => result;
  chain.maybeSingle = async () => result;
  const from = vi.fn(() => chain);
  return { client: { from } as never, from, calls };
}

function setup(over: { role?: string; headers?: typeof goodHeaders; env?: NodeJS.ProcessEnv; writesEnabled?: boolean; authError?: unknown; result?: { data?: unknown; error?: unknown } } = {}) {
  const m = mockClient(over.result);
  const handlers = createAdminWriteHandlers({
    headers: over.headers ?? goodHeaders,
    env: over.env ?? stagingEnv,
    writesEnabled: over.writesEnabled,
    authorize: async () => {
      if (over.authError) throw over.authError;
      return { id: 'synthetic-user', role: over.role ?? 'admin' };
    },
    getClient: () => m.client,
  });
  return { handlers, ...m };
}
const brand = { name: 'Synthetic Brand', slug: 'synthetic-brand', description: '' };
const status = (s: number) => Object.assign(new Error('x'), { status: s });

describe('write handlers: disabled by default', () => {
  it('ADMIN_WRITES_ENABLED is false and no handler is wired anywhere', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
    for (const dir of ['app', 'components']) {
      const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
      for (const f of walk(path.join(root, dir))) {
        expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/writeHandlers|createAdminWriteHandlers/);
      }
    }
  });
  it('never touches the database while writes are off, for every handler', async () => {
    const { handlers, from } = setup();
    const results = await Promise.all([
      handlers.createBrand(brand),
      handlers.updateBrand({ id: UUID, values: brand }),
      handlers.createProduct({}),
      handlers.updateProduct({ id: UUID, values: {} }),
      handlers.createEvent({}),
      handlers.updateEvent({ id: UUID, values: {} }),
    ]);
    for (const r of results) expect(r.success).toBe(false);
    expect(results[0]).toMatchObject({ code: 'writes_disabled' });
    expect(results[1]).toMatchObject({ code: 'writes_disabled' });
    expect(from).not.toHaveBeenCalled();
  });
});

describe('write handlers: security checks (writes force-enabled on a mock client only)', () => {
  it('rejects unauthenticated and forbidden callers', async () => {
    const unauthenticated = setup({ authError: status(401), writesEnabled: true });
    const forbidden = setup({ authError: status(403), writesEnabled: true });
    expect(await unauthenticated.handlers.createBrand(brand)).toMatchObject({ code: 'unauthenticated' });
    expect(await forbidden.handlers.createBrand(brand)).toMatchObject({ code: 'forbidden' });
    expect(unauthenticated.from).not.toHaveBeenCalled();
    expect(forbidden.from).not.toHaveBeenCalled();
  });
  it('rejects managers and customers; allows owner and admin', async () => {
    for (const role of ['manager', 'customer', '']) {
      const s = setup({ role, writesEnabled: true });
      expect(await s.handlers.createBrand(brand)).toMatchObject({ code: 'forbidden' });
      expect(s.from).not.toHaveBeenCalled();
    }
    for (const role of ['owner', 'admin']) {
      expect((await setup({ role, writesEnabled: true }).handlers.createBrand(brand)).success).toBe(true);
    }
  });
  it('rejects cross-origin requests before authorizing', async () => {
    const authorize = vi.fn();
    const h = createAdminWriteHandlers({ headers: evilHeaders, env: stagingEnv, writesEnabled: true, authorize, getClient: () => mockClient().client });
    expect(await h.createBrand(brand)).toMatchObject({ code: 'csrf_failed' });
    expect(authorize).not.toHaveBeenCalled();
  });
  it('rejects requests with no Origin header', async () => {
    const h = setup({ headers: { get: (n: string) => (n.toLowerCase() === 'host' ? 'localhost:3001' : null) }, writesEnabled: true }).handlers;
    expect(await h.createBrand(brand)).toMatchObject({ code: 'csrf_failed' });
  });
  it('returns field errors for invalid data without writing', async () => {
    const s = setup({ writesEnabled: true });
    const r = await s.handlers.createBrand({ name: '', slug: 'Bad Slug' });
    expect(r).toMatchObject({ success: false, code: 'invalid_input' });
    expect(s.from).not.toHaveBeenCalled();
    const bad = await s.handlers.updateBrand({ id: 'not-a-uuid', values: brand });
    expect(bad).toMatchObject({ code: 'invalid_input' });
    const badBrand = await s.handlers.createProduct({ name: 'P', slug: 'p', brand_id: 'nope', call_for_price: false, availability: 'available', status: 'draft', is_new: false, staff_pick: false, limited_release: false });
    expect(badBrand).toMatchObject({ code: 'invalid_input', fieldErrors: { brand_id: expect.any(String) } });
  });
  it('maps a unique violation to a duplicate-slug field error', async () => {
    const s = setup({ writesEnabled: true, result: { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "brands_slug_key"' } } });
    const r = await s.handlers.createBrand(brand);
    expect(r).toMatchObject({ success: false, code: 'duplicate_slug', fieldErrors: { slug: expect.any(String) } });
    expect(JSON.stringify(r)).not.toContain('brands_slug_key');
  });
  it('fails closed with a generic message when the database (including the audit trigger) errors', async () => {
    const s = setup({ writesEnabled: true, result: { data: null, error: { code: 'P0001', message: 'audit insert failed: secret detail' } } });
    const r = await s.handlers.createBrand(brand);
    expect(r).toMatchObject({ success: false, code: 'failed' });
    expect(JSON.stringify(r)).not.toMatch(/audit|secret/);
  });
  it('reports a missing record on update as a failure, not a success', async () => {
    const s = setup({ writesEnabled: true, result: { data: null, error: null } });
    expect(await s.handlers.updateBrand({ id: UUID, values: brand })).toMatchObject({ success: false, code: 'failed' });
  });
  it('refuses to write outside the approved staging project', async () => {
    const prodLike = { NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co' } as unknown as NodeJS.ProcessEnv;
    const s = setup({ env: prodLike, writesEnabled: true });
    expect(await s.handlers.createBrand(brand)).toMatchObject({ code: 'not_staging' });
    expect(s.from).not.toHaveBeenCalled();
    const mixed = { ...stagingEnv, SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co' } as NodeJS.ProcessEnv;
    expect(stagingEnvironmentProblem(mixed)).not.toBeNull();
    expect(stagingEnvironmentProblem({} as NodeJS.ProcessEnv)).not.toBeNull();
    expect(stagingEnvironmentProblem(stagingEnv)).toBeNull();
    expect(stagingEnvironmentProblem(prodLike)).not.toContain('abcdefghijklmnopqrst');
  });
  it('uses the writer only on the happy path and maps data to columns', async () => {
    const s = setup({ writesEnabled: true });
    const r = await s.handlers.createProduct({
      name: 'P', slug: 'p', brand_id: UUID, price: '12.50', call_for_price: false, availability: 'available', status: 'draft',
      is_new: false, staff_pick: false, limited_release: false,
    });
    expect(r).toEqual({ success: true, data: { id: UUID } });
    expect(s.calls.insert).toHaveBeenCalledWith(expect.objectContaining({ price_cents: 1250, brand_id: UUID }));
  });
  it('keeps the staging ref identical to the env checker script', () => {
    expect(fs.readFileSync(path.join(root, 'scripts/checkStagingEnv.mjs'), 'utf8')).toContain(`STAGING_REF = '${STAGING_PROJECT_REF}'`);
  });
  it('write modules contain no service-role key and no client-only imports', () => {
    for (const f of ['lib/admin/writeHandlers.ts', 'lib/admin/writeGuards.ts', 'lib/admin/timezone.ts']) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      expect(src, f).not.toMatch(/SERVICE_ROLE|service_role|use client|console\./);
    }
  });
});

describe('event timezone handling', () => {
  it('recommends America/New_York', () => {
    expect(BUSINESS_TIMEZONE).toBe('America/New_York');
  });
  it('converts summer and winter local times to UTC', () => {
    expect(localInputToUtcIso('2026-07-04T18:00')).toBe('2026-07-04T22:00:00.000Z');
    expect(localInputToUtcIso('2026-01-15T18:00')).toBe('2026-01-15T23:00:00.000Z');
  });
  it('round-trips through UTC, including either side of DST changes', () => {
    for (const local of ['2026-03-08T01:59', '2026-03-08T03:00', '2026-11-01T00:30', '2026-11-01T02:00', '2026-12-31T23:59']) {
      const utc = localInputToUtcIso(local)!;
      expect(utcIsoToLocalInput(utc)).toBe(local);
    }
  });
  it('rejects nonexistent and malformed times', () => {
    expect(localInputToUtcIso('2026-03-08T02:30')).toBeNull();
    expect(localInputToUtcIso('not-a-date')).toBeNull();
    expect(localInputToUtcIso('2026-02-30T10:00')).toBeNull();
    expect(localInputToUtcIso('')).toBeNull();
  });
  it('picks the earlier instant in the repeated autumn hour', () => {
    expect(localInputToUtcIso('2026-11-01T01:30')).toBe('2026-11-01T05:30:00.000Z');
  });
  it('formats for display with the zone abbreviation', () => {
    expect(formatBusinessDateTime('2026-07-04T22:00:00.000Z')).toBe('2026-07-04 18:00 EDT');
    expect(formatBusinessDateTime('2026-01-15T23:00:00.000Z')).toBe('2026-01-15 18:00 EST');
    expect(formatBusinessDateTime(null)).toBe('—');
    expect(formatBusinessDateTime('garbage')).toBe('—');
    expect(utcIsoToLocalInput('')).toBe('');
  });
  it('event rows are written as UTC', () => {
    const parsed = eventWriteSchema.parse({ title: 'T', slug: 't', start_at: '2026-07-04T18:00', end_at: '2026-07-04T20:00', status: 'draft', age_21_plus: true, featured: false });
    expect(eventToRow(parsed)).toMatchObject({ start_at: '2026-07-04T22:00:00.000Z', end_at: '2026-07-05T00:00:00.000Z' });
    expect(eventWriteSchema.safeParse({ title: 'T', slug: 't', start_at: '2026-03-08T02:30', status: 'draft', age_21_plus: true, featured: false }).success).toBe(false);
  });
  it('product price conversion avoids float drift', () => {
    const parsed = productWriteSchema.parse({ name: 'P', slug: 'p', price: '19.99', call_for_price: false, availability: 'available', status: 'draft', is_new: false, staff_pick: false, limited_release: false });
    expect(productToRow(parsed).price_cents).toBe(1999);
  });
});
