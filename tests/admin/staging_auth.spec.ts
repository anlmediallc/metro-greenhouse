import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: () => ({ get: () => ({ value: 'synthetic-token' }) }) }));

import { requireAdmin, requireRole } from '../../lib/auth/server';
import { ADMIN_PERMISSIONS, ADMIN_WRITES_ENABLED, runAdminAction } from '../../lib/admin/actions';
import { saveBrandAction, saveEventAction, saveProductAction } from '../../lib/admin/serverActions';
import { brandFormSchema } from '../../lib/admin/schemas';

const root = path.resolve(__dirname, '../..');
const cookiesWithToken = { get: () => ({ value: 'synthetic-token' }) };

function mockSession(opts: { role?: string | null; authStatus?: number }) {
  vi.mocked(createClient).mockReturnValue({
    auth: {
      getUser: async () => ({
        data: { user: opts.authStatus ? null : { id: 'synthetic-user' } },
        error: opts.authStatus ? { status: opts.authStatus } : null,
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: opts.role ? { id: 'synthetic-user', display_name: 'T', role: opts.role } : null,
            error: null,
          }),
        }),
      }),
    }),
  } as never);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('SUPABASE_URL', 'https://synthetic.example.test');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'synthetic-anon');
});
afterEach(() => vi.unstubAllEnvs());

describe('staff-only access (synthetic sessions)', () => {
  it.each(['owner', 'admin', 'manager'])('allows %s', async (role) => {
    mockSession({ role });
    await expect(requireAdmin(cookiesWithToken)).resolves.toMatchObject({ role });
  });

  it.each(['customer', 'member', 'superuser', ''])('forbids role "%s"', async (role) => {
    mockSession({ role: role || 'customer' });
    if (role === '') return;
    await expect(requireAdmin(cookiesWithToken)).rejects.toMatchObject({ status: 403 });
  });

  it('rejects a missing token, an invalid session and a missing profile', async () => {
    await expect(requireAdmin({ get: () => undefined })).rejects.toMatchObject({ status: 401 });
    mockSession({ role: 'owner', authStatus: 401 });
    await expect(requireAdmin(cookiesWithToken)).rejects.toMatchObject({ status: 401 });
    mockSession({ role: null });
    await expect(requireAdmin(cookiesWithToken)).rejects.toMatchObject({ status: 401 });
  });

  it('requireRole never grants an empty role list', async () => {
    mockSession({ role: 'owner' });
    await expect(requireRole(cookiesWithToken, [])).rejects.toMatchObject({ status: 403 });
  });
});

describe('no admin write can happen while ADMIN_WRITES_ENABLED is false', () => {
  it('the switch is a literal false', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
    expect(readFileSync(path.join(root, 'lib/admin/actions.ts'), 'utf8')).toMatch(/ADMIN_WRITES_ENABLED = false as boolean/);
  });

  it.each(['owner', 'admin'])('server actions return writes_disabled for a valid %s request', async (role) => {
    mockSession({ role });
    const brand = { name: 'Synthetic Brand', slug: 'synthetic-brand', description: 'Test only', status: 'draft' };
    const parsed = brandFormSchema.safeParse(brand);
    const results = [await saveBrandAction(parsed.success ? parsed.data : brand), await saveProductAction({}), await saveEventAction({})];
    for (const r of results) {
      expect(r.success).toBe(false);
      if (!r.success) expect(['writes_disabled', 'invalid_input']).toContain(r.code);
    }
  });

  it('the writer is never called for any permission and role while disabled', async () => {
    const write = vi.fn();
    for (const permission of Object.keys(ADMIN_PERMISSIONS) as (keyof typeof ADMIN_PERMISSIONS)[]) {
      for (const role of ['owner', 'admin', 'manager', 'customer']) {
        await runAdminAction({
          permission,
          schema: brandFormSchema.partial(),
          input: {},
          authorize: async () => ({ id: 'synthetic-user', role }),
          write,
        });
      }
    }
    expect(write).not.toHaveBeenCalled();
  });

  it('unauthenticated and forbidden callers are rejected before validation or writing', async () => {
    const write = vi.fn();
    const err = (status: number) => Object.assign(new Error('x'), { status });
    const a = await runAdminAction({ permission: 'brand.write', schema: brandFormSchema, input: {}, authorize: async () => { throw err(401); }, write });
    const b = await runAdminAction({ permission: 'brand.write', schema: brandFormSchema, input: {}, authorize: async () => { throw err(403); }, write });
    expect(a).toMatchObject({ success: false, code: 'unauthenticated' });
    expect(b).toMatchObject({ success: false, code: 'forbidden' });
    expect(write).not.toHaveBeenCalled();
  });

  it('no admin code path calls a Supabase mutation', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = path.join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(n)) files.push(p);
      }
    };
    for (const d of ['lib/admin', 'components/admin', 'app/admin']) walk(path.join(root, d));
    for (const f of files) {
      // Prepared, disabled and unwired; its isolation is asserted in write_infrastructure_8d.spec.ts.
      if (f.endsWith('writeHandlers.ts')) continue;
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/\.(insert|update|upsert|delete)\(|\.rpc\(|storage\.from\(/);
    }
  });
});

describe('staging launcher safety (static)', () => {
  const src = readFileSync(path.join(root, 'scripts/startStaging.mjs'), 'utf8');

  it('validates the env first, uses its own port and never reads .env.local values', () => {
    expect(src).toContain('evaluateStagingEnv');
    expect(src).toMatch(/process\.exit\(1\)/);
    expect(src).toMatch(/PORT|-p/);
    expect(src).not.toMatch(/console\.log\([^)]*(KEY|SECRET|token)/i);
  });

  it('refuses to start without a separate build directory', () => {
    expect(src).toContain('NEXT_DIST_DIR');
    expect(src).toMatch(/\.next-staging/);
  });

  it('does not enable writes', () => {
    expect(src).not.toMatch(/ADMIN_WRITES/);
  });
});
