import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const signIn = vi.fn();
vi.mock('../../lib/supabaseClient', () => ({ supabase: { auth: { signInWithPassword: (a: unknown) => signIn(a) } } }));
const requireAdmin = vi.fn();
vi.mock('../../lib/auth/server', () => ({ requireAdmin: (c: unknown) => requireAdmin(c), clearSessionHeaders: () => ['sb-access-token=; Max-Age=0'] }));

import { POST as signinPost } from '../../app/admin/signin/auth/route';
import { SIGNIN_FAILED_MESSAGE, SIGNIN_UNAVAILABLE_MESSAGE } from '../../lib/auth/messages';
import { POST as signoutPost } from '../../app/admin/signout/route';
import { isSameOrigin } from '../../lib/auth/origin';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

const root = path.resolve(__dirname, '../..');
const req = (body: unknown, headers: Record<string, string> = { origin: 'http://localhost:3001', host: 'localhost:3001' }, raw?: string) =>
  new Request('http://localhost:3001/admin/signin/auth/', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: raw ?? JSON.stringify(body) });
const good = { email: 'owner@example.test', password: 'synthetic-password' };
const session = { access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: 3600 };

beforeEach(() => {
  vi.resetAllMocks();
});

describe('Origin check', () => {
  it('accepts matching origin and host, including forwarded host', () => {
    expect(isSameOrigin(req(good))).toBe(true);
    expect(isSameOrigin(req(good, { origin: 'https://site.example.test', host: 'site.example.test' }))).toBe(true);
  });
  it('rejects missing, foreign and malformed origins', () => {
    expect(isSameOrigin(req(good, { host: 'localhost:3001' }))).toBe(false);
    expect(isSameOrigin(req(good, { origin: 'https://evil.example.test', host: 'localhost:3001' }))).toBe(false);
    expect(isSameOrigin(req(good, { origin: 'null', host: 'localhost:3001' }))).toBe(false);
    expect(isSameOrigin(req(good, { origin: 'http://localhost:3001.evil.test', host: 'localhost:3001' }))).toBe(false);
  });
  it('sign-in and sign-out reject cross-origin posts before doing anything', async () => {
    const bad = { origin: 'https://evil.example.test', host: 'localhost:3001' };
    expect((await signinPost(req(good, bad))).status).toBe(403);
    expect((await signoutPost(req({}, bad))).status).toBe(403);
    expect(signIn).not.toHaveBeenCalled();
  });
});

describe('sign-in errors and role verification', () => {
  it('returns one generic message for bad credentials and never the provider text', async () => {
    signIn.mockResolvedValue({ data: { session: null }, error: { message: 'Invalid login credentials for owner@example.test', status: 400 } });
    const r = await signinPost(req(good));
    const body = await r.json();
    expect(r.status).toBe(401);
    expect(body.error).toBe(SIGNIN_FAILED_MESSAGE);
    expect(JSON.stringify(body)).not.toContain('owner@example.test');
    expect(r.headers.get('set-cookie')).toBeNull();
  });

  it('rejects malformed bodies without calling the provider', async () => {
    for (const r of [await signinPost(req({ email: 'nope', password: 'x' })), await signinPost(req({ email: good.email })), await signinPost(req(null, undefined, '{bad json')), await signinPost(req({ email: good.email, password: 'x'.repeat(300) }))]) {
      expect(r.status).toBe(400);
      expect((await r.json()).error).toBe(SIGNIN_FAILED_MESSAGE);
    }
    expect(signIn).not.toHaveBeenCalled();
  });

  it.each(['owner', 'admin', 'manager'])('issues cookies for %s', async (role) => {
    signIn.mockResolvedValue({ data: { session }, error: null });
    requireAdmin.mockResolvedValue({ id: 'u', role });
    const r = await signinPost(req(good));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ success: true });
    expect(r.headers.get('set-cookie')).toContain('sb-access-token=synthetic-access');
    expect(requireAdmin).toHaveBeenCalledOnce();
  });

  it('a valid customer login gets the same generic failure and no cookies', async () => {
    signIn.mockResolvedValue({ data: { session }, error: null });
    requireAdmin.mockRejectedValue(Object.assign(new Error('Forbidden'), { status: 403 }));
    const r = await signinPost(req(good));
    expect(r.status).toBe(401);
    expect((await r.json()).error).toBe(SIGNIN_FAILED_MESSAGE);
    expect(r.headers.get('set-cookie')).toBeNull();
  });

  it('reports provider and profile-lookup outages as temporary, without cookies or detail', async () => {
    signIn.mockResolvedValue({ data: { session: null }, error: { message: 'upstream down secret', status: 503 } });
    let r = await signinPost(req(good));
    expect(r.status).toBe(503);
    expect((await r.json()).error).toBe(SIGNIN_UNAVAILABLE_MESSAGE);
    signIn.mockResolvedValue({ data: { session }, error: null });
    requireAdmin.mockRejectedValue(new Error('db secret detail'));
    r = await signinPost(req(good));
    expect(r.status).toBe(503);
    expect(JSON.stringify(await r.json())).not.toContain('secret');
    expect(r.headers.get('set-cookie')).toBeNull();
  });
});

describe('security headers', () => {
  const cfg = createRequire(__filename)(path.join(root, 'next.config.js')) as { headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> };

  it('sets framing, sniffing, referrer and permissions protections on every route', async () => {
    const all = (await cfg.headers()).find((h) => h.source === '/:path*')!.headers;
    const map = Object.fromEntries(all.map((h) => [h.key, h.value]));
    expect(map['X-Content-Type-Options']).toBe('nosniff');
    expect(map['X-Frame-Options']).toBe('DENY');
    expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(map['Permissions-Policy']).toContain('camera=()');
    expect(map['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  });

  it('does not set a script-src or connect-src that could break Next.js or Supabase', async () => {
    const csp = (await cfg.headers())[0].headers.find((h) => h.key === 'Content-Security-Policy')!.value;
    expect(csp).not.toMatch(/script-src|default-src|connect-src|style-src/);
  });

  it('admin pages are never cached', async () => {
    const admin = (await cfg.headers()).find((h) => h.source === '/admin/:path*')!;
    expect(admin.headers).toContainEqual({ key: 'Cache-Control', value: 'no-store' });
  });

  it('keeps existing config including the isolated build directory', () => {
    const src = readFileSync(path.join(root, 'next.config.js'), 'utf8');
    expect(src).toContain("distDir: process.env.NEXT_DIST_DIR || '.next'");
    expect(src).toContain('trailingSlash: true');
  });
});

describe('dev showcase and writes', () => {
  it('/dev/ui-showcase always 404s in production', () => {
    const src = readFileSync(path.join(root, 'app/dev/ui-showcase/page.tsx'), 'utf8');
    expect(src).toMatch(/if \(process\.env\.NODE_ENV === 'production'\) notFound\(\)/);
    expect(src).not.toContain('ENABLE_UI_SHOWCASE');
  });
  it('admin writes remain disabled', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });
});
