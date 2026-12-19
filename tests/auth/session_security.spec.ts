import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const refreshSession = vi.fn();
const setSession = vi.fn();
const signOut = vi.fn();
const resetPasswordForEmail = vi.fn();
const verifyOtp = vi.fn();
const updateUser = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      refreshSession: (a: unknown) => refreshSession(a),
      resetPasswordForEmail: (...a: unknown[]) => resetPasswordForEmail(...a),
      verifyOtp: (a: unknown) => verifyOtp(a),
      updateUser: (a: unknown) => updateUser(a),
      setSession: (a: unknown) => setSession(a),
      signOut: (a: unknown) => signOut(a),
    },
  }),
}));
const requireAdmin = vi.fn();
vi.mock('../../lib/auth/server', () => ({
  requireAdmin: (c: unknown) => requireAdmin(c),
  clearSessionHeaders: () => ['sb-access-token=; Max-Age=0', 'sb-refresh-token=; Max-Age=0'],
}));
const cookieGet = vi.fn();
vi.mock('next/headers', () => ({ cookies: () => ({ get: (n: string) => cookieGet(n) }) }));
const redirect = vi.fn((to: string) => {
  throw new Error(`REDIRECT:${to}`);
});
vi.mock('next/navigation', () => ({ redirect: (to: string) => redirect(to) }));

import { GET as refreshGet } from '../../app/admin/session/refresh/route';
import { POST as signoutPost } from '../../app/admin/signout/route';
import { POST as forgotPost } from '../../app/admin/forgot-password/request/route';
import { POST as resetPost } from '../../app/admin/reset-password/submit/route';
import { FORGOT_PASSWORD_MESSAGE, RESET_INVALID_LINK_MESSAGE } from '../../lib/auth/messages';
import { guardAdminPage } from '../../lib/admin/guard';
import { buildRecoveryRedirect, safeAdminPath, getAllowedAdminOrigins, refreshSessionWith, revokeSession } from '../../lib/auth/session';
import { isSameOrigin } from '../../lib/auth/origin';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

const root = path.resolve(__dirname, '../..');
const ok = { origin: 'http://localhost:3001', host: 'localhost:3001' };
const evil = { origin: 'https://evil.example.test', host: 'localhost:3001' };
const post = (url: string, body: unknown, headers: Record<string, string> = ok) =>
  new Request(`http://localhost:3001${url}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const getReq = (url: string, headers: Record<string, string> = {}) => new Request(`http://localhost:3001${url}`, { headers });
const cookies = (res: Response) => (res.headers.getSetCookie?.() ?? []).join('\n');

beforeEach(() => {
  vi.resetAllMocks();
  redirect.mockImplementation((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  });
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://synthetic.example.test';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'synthetic-anon';
});

describe('session refresh route', () => {
  const sess = { data: { session: { access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 3600 } }, error: null };

  it('issues new HttpOnly cookies after re-verifying the role', async () => {
    refreshSession.mockResolvedValue(sess);
    requireAdmin.mockResolvedValue({ role: 'manager' });
    const res = await refreshGet(getReq('/admin/session/refresh/?next=/admin/products/', { cookie: 'sb-refresh-token=old-refresh' }));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('http://localhost:3001/admin/products/');
    expect(requireAdmin).toHaveBeenCalledTimes(1);
    const set = cookies(res);
    expect(set).toContain('sb-access-token=new-access');
    expect(set).toContain('HttpOnly');
    expect(set).toContain('SameSite=Lax');
    expect(set).toMatch(/Max-Age=\d+/);
  });

  it('clears cookies and redirects to sign-in when refresh fails', async () => {
    refreshSession.mockResolvedValue({ data: { session: null }, error: { message: 'Invalid Refresh Token', status: 400 } });
    const res = await refreshGet(getReq('/admin/session/refresh/', { cookie: 'sb-refresh-token=old-refresh' }));
    expect(res.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
    expect(cookies(res)).toContain('Max-Age=0');
    expect(requireAdmin).not.toHaveBeenCalled();
  });

  it('does not issue cookies when the refreshed user is not staff', async () => {
    refreshSession.mockResolvedValue(sess);
    requireAdmin.mockRejectedValue(Object.assign(new Error('forbidden'), { status: 403 }));
    const res = await refreshGet(getReq('/admin/session/refresh/', { cookie: 'sb-refresh-token=old-refresh' }));
    expect(res.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
    expect(cookies(res)).not.toContain('new-access');
  });

  it('keeps cookies on transient failures (network, 5xx, 429) so a retry or concurrent refresh is not signed out', async () => {
    for (const failure of [() => refreshSession.mockRejectedValue(new Error('network')), () => refreshSession.mockResolvedValue({ data: { session: null }, error: { message: 'x', status: 503 } }), () => refreshSession.mockResolvedValue({ data: { session: null }, error: { message: 'x', status: 429 } })]) {
      failure();
      const res = await refreshGet(getReq('/admin/session/refresh/', { cookie: 'sb-refresh-token=old-refresh' }));
      expect(res.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
      expect(cookies(res)).toBe('');
    }
  });

  it('shares one in-flight refresh between concurrent requests with the same token', async () => {
    let resolve!: (v: unknown) => void;
    refreshSession.mockImplementation(() => new Promise((r) => (resolve = r)));
    const a = refreshSessionWith('same-refresh-token');
    const b = refreshSessionWith('same-refresh-token');
    resolve(sess);
    const [ra, rb] = await Promise.all([a, b]);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(ra).toEqual(rb);
    expect(ra.ok).toBe(true);
    refreshSession.mockResolvedValue(sess);
    await refreshSessionWith('same-refresh-token');
    expect(refreshSession).toHaveBeenCalledTimes(2);
  });

  it('rejects non-same-origin fetch metadata', async () => {
    const r = await refreshGet(getReq('/admin/session/refresh/', { cookie: 'sb-refresh-token=x', 'sec-fetch-site': 'same-site' }));
    expect(r.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('rejects cross-site requests and requests without a refresh cookie', async () => {
    const a = await refreshGet(getReq('/admin/session/refresh/', { cookie: 'sb-refresh-token=x', 'sec-fetch-site': 'cross-site' }));
    const b = await refreshGet(getReq('/admin/session/refresh/'));
    for (const r of [a, b]) expect(r.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('never redirects to an external or session path via next', async () => {
    expect(safeAdminPath('https://evil.example.test/')).toBe('/admin/');
    expect(safeAdminPath('//evil.example.test')).toBe('/admin/');
    expect(safeAdminPath('/admin/../etc')).toBe('/admin/');
    expect(safeAdminPath('/adminx')).toBe('/admin/');
    expect(safeAdminPath('/admin/session/refresh/')).toBe('/admin/');
    expect(safeAdminPath('/admin/events/')).toBe('/admin/events/');
  });
});

describe('guard', () => {
  it('sends expired sessions with a refresh cookie to the refresh route', async () => {
    requireAdmin.mockRejectedValue(Object.assign(new Error('x'), { status: 401 }));
    cookieGet.mockImplementation((n: string) => (n === 'sb-refresh-token' ? { value: 'r' } : undefined));
    await expect(guardAdminPage()).rejects.toThrow('REDIRECT:/admin/session/refresh/');
  });
  it('sends unauthenticated users to sign-in and non-staff home', async () => {
    cookieGet.mockReturnValue(undefined);
    requireAdmin.mockRejectedValue(Object.assign(new Error('x'), { status: 401 }));
    await expect(guardAdminPage()).rejects.toThrow('REDIRECT:/admin/signin');
    requireAdmin.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }));
    cookieGet.mockImplementation((n: string) => (n === 'sb-refresh-token' ? { value: 'r' } : undefined));
    await expect(guardAdminPage()).rejects.toThrow('REDIRECT:/');
  });
});

describe('sign-out', () => {
  it('revokes the session server-side, clears cookies and redirects', async () => {
    setSession.mockResolvedValue({ data: { session: { access_token: 'live-token' } }, error: null });
    signOut.mockResolvedValue({ error: null });
    const res = await signoutPost(post('/admin/signout/', {}, { ...ok, cookie: 'sb-access-token=live-token; sb-refresh-token=live-refresh' }));
    expect(setSession).toHaveBeenCalledWith({ access_token: 'live-token', refresh_token: 'live-refresh' });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('http://localhost:3001/admin/signin/');
    expect(cookies(res)).toContain('Max-Age=0');
  });
  it('still clears cookies when revocation fails', async () => {
    setSession.mockResolvedValue({ data: { session: { access_token: 'live-token' } }, error: null });
    signOut.mockRejectedValue(new Error('down'));
    const res = await signoutPost(post('/admin/signout/', {}, { ...ok, cookie: 'sb-access-token=live-token; sb-refresh-token=live-refresh' }));
    expect(cookies(res)).toContain('Max-Age=0');
  });
  it('rejects cross-origin without revoking', async () => {
    const res = await signoutPost(post('/admin/signout/', {}, { ...evil, cookie: 'sb-access-token=t' }));
    expect(res.status).toBe(403);
    expect(setSession).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });
  it('uses only the public signOut API: no admin namespace and no service-role key', () => {
    const src = readFileSync(path.join(root, 'lib/auth/session.ts'), 'utf8') + readFileSync(path.join(root, 'app/admin/reset-password/submit/route.ts'), 'utf8') + readFileSync(path.join(root, 'app/admin/signout/route.ts'), 'utf8');
    expect(src).not.toMatch(/auth\.admin|\.admin\.signOut/);
    expect(src).toMatch(/auth\.signOut\(\{ scope/);
  });
  it('revokeSession: refresh-token-only sessions are loaded by refresh; already-dead sessions count as revoked; transient errors do not', async () => {
    refreshSession.mockResolvedValue({ data: { session: { access_token: 'a' } }, error: null });
    signOut.mockResolvedValue({ error: null });
    expect(await revokeSession({ refreshToken: 'r' }, 'local')).toBe(true);
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    setSession.mockResolvedValue({ data: { session: null }, error: { message: 'x', status: 401 } });
    expect(await revokeSession({ accessToken: 'a', refreshToken: 'r' })).toBe(true);
    setSession.mockResolvedValue({ data: { session: null }, error: { message: 'x', status: 503 } });
    expect(await revokeSession({ accessToken: 'a', refreshToken: 'r' })).toBe(false);
    expect(await revokeSession({ accessToken: 'a' })).toBe(false);
    expect(await revokeSession({})).toBe(true);
  });
  it('AdminShell renders a POST sign-out form', () => {
    const src = readFileSync(path.join(root, 'components/admin/AdminShell.tsx'), 'utf8');
    expect(src).toContain('action="/admin/signout/"');
    expect(src).toMatch(/method="post"/i);
  });
});

describe('forgot password', () => {
  it('returns the same message whether or not the account exists or the provider errors', async () => {
    resetPasswordForEmail.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: 'User not found' } }).mockRejectedValueOnce(new Error('x'));
    for (let i = 0; i < 3; i++) {
      const r = await forgotPost(post('/admin/forgot-password/request/', { email: 'someone@example.test' }));
      expect(r.status).toBe(200);
      expect((await r.json()).message).toBe(FORGOT_PASSWORD_MESSAGE);
    }
  });
  it('sends only an approved same-origin redirect', async () => {
    resetPasswordForEmail.mockResolvedValue({ error: null });
    await forgotPost(post('/admin/forgot-password/request/', { email: 'a@example.test' }));
    expect(resetPasswordForEmail).toHaveBeenCalledWith('a@example.test', { redirectTo: 'http://localhost:3001/admin/reset-password/' });
  });
  it('rejects cross-origin and invalid emails without calling Supabase', async () => {
    expect((await forgotPost(post('/admin/forgot-password/request/', { email: 'a@example.test' }, evil))).status).toBe(403);
    expect((await forgotPost(post('/admin/forgot-password/request/', { email: 'nope' }))).status).toBe(400);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });
  it('redirect allowlist rejects external, spoofed and unapproved hosts; production fails closed', () => {
    const r = (origin: string, host: string) => new Request('https://x.test/', { method: 'POST', headers: { origin, host } });
    const prod = { NODE_ENV: 'production' } as NodeJS.ProcessEnv;
    expect(buildRecoveryRedirect(r('https://evil.example.test', 'evil.example.test'), { ...prod, ADMIN_ALLOWED_ORIGINS: 'https://admin.example.test' })).toBeNull();
    expect(buildRecoveryRedirect(r('https://admin.example.test', 'admin.example.test'), prod)).toBeNull();
    expect(buildRecoveryRedirect(r('https://admin.example.test', 'admin.example.test'), { ...prod, ADMIN_ALLOWED_ORIGINS: 'https://admin.example.test' })).toBe('https://admin.example.test/admin/reset-password/');
    expect(buildRecoveryRedirect(r('https://other.example.test', 'admin.example.test'), { ...prod, ADMIN_ALLOWED_ORIGINS: 'https://admin.example.test' })).toBeNull();
    expect(getAllowedAdminOrigins({ ...prod, ADMIN_ALLOWED_ORIGINS: 'http://insecure.example.test' })).toEqual([]);
  });
});

describe('reset password', () => {
  const body = { token_hash: 'abcdefgh12345678', password: 'a-long-synthetic-pass' };
  it('verifies, updates, revokes all sessions and issues no session cookies', async () => {
    verifyOtp.mockResolvedValue({ data: { session: { access_token: 'tmp' } }, error: null });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });
    const r = await resetPost(post('/admin/reset-password/submit/', body));
    expect(r.status).toBe(200);
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: body.token_hash, type: 'recovery' });
    expect(signOut).toHaveBeenCalledWith({ scope: 'global' });
    expect(cookies(r)).not.toContain('tmp');
    expect(cookies(r)).toContain('Max-Age=0');
  });
  it('reports a revocation failure instead of silently succeeding', async () => {
    verifyOtp.mockResolvedValue({ data: { session: { access_token: 'tmp' } }, error: null });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: { message: 'x', status: 500 } });
    const r = await resetPost(post('/admin/reset-password/submit/', body));
    expect(r.status).toBe(502);
    expect((await r.json()).success).toBe(false);
  });
  it('returns a generic invalid-link error for bad or expired tokens', async () => {
    verifyOtp.mockResolvedValue({ data: { session: null }, error: { message: 'Token has expired' } });
    const r = await resetPost(post('/admin/reset-password/submit/', body));
    expect(r.status).toBe(400);
    expect((await r.json()).error).toBe(RESET_INVALID_LINK_MESSAGE);
    expect(updateUser).not.toHaveBeenCalled();
  });
  it('rejects weak passwords, malformed tokens and cross-origin before calling Supabase', async () => {
    expect((await resetPost(post('/admin/reset-password/submit/', { ...body, password: 'short' }))).status).toBe(400);
    expect((await resetPost(post('/admin/reset-password/submit/', { ...body, token_hash: 'bad token!' }))).status).toBe(400);
    expect((await resetPost(post('/admin/reset-password/submit/', body, evil))).status).toBe(403);
    expect(verifyOtp).not.toHaveBeenCalled();
  });
  it('does not consume the token on page render', () => {
    const src = readFileSync(path.join(root, 'app/admin/reset-password/page.tsx'), 'utf8');
    expect(src).not.toMatch(/verifyOtp|supabase/i);
    expect(src).toContain("referrer: 'no-referrer'");
  });
});

describe('Origin check ignores forwarded headers', () => {
  const r = (headers: Record<string, string>) => new Request('http://localhost:3001/x', { method: 'POST', headers });
  it('does not trust X-Forwarded-Host', () => {
    expect(isSameOrigin(r({ origin: 'https://evil.example.test', host: 'localhost:3001', 'x-forwarded-host': 'evil.example.test' }), { NODE_ENV: 'development' } as NodeJS.ProcessEnv)).toBe(false);
    expect(isSameOrigin(r({ origin: 'https://site.example.test', host: 'internal', 'x-forwarded-host': 'site.example.test' }), { NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBe(false);
  });
  it('accepts a Host match, or an origin explicitly approved by the operator', () => {
    const prod = { NODE_ENV: 'production' } as NodeJS.ProcessEnv;
    expect(isSameOrigin(r({ origin: 'https://site.example.test', host: 'site.example.test' }), prod)).toBe(true);
    expect(isSameOrigin(r({ origin: 'https://site.example.test', host: 'internal' }), { ...prod, ADMIN_ALLOWED_ORIGINS: 'https://site.example.test' })).toBe(true);
  });
  it('rejects plain http origins in production', () => {
    expect(isSameOrigin(r({ origin: 'http://site.example.test', host: 'site.example.test' }), { NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBe(false);
  });
  it('a forwarded host cannot make a reset link point at an external site', () => {
    const req = new Request('https://x.test/', { method: 'POST', headers: { origin: 'https://evil.example.test', host: 'admin.example.test', 'x-forwarded-host': 'evil.example.test' } });
    expect(buildRecoveryRedirect(req, { NODE_ENV: 'production', ADMIN_ALLOWED_ORIGINS: 'https://admin.example.test' } as NodeJS.ProcessEnv)).toBeNull();
  });
});

describe('invariants', () => {
  it('admin writes stay disabled and no session helper uses the service-role key', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
    expect(readFileSync(path.join(root, 'lib/auth/session.ts'), 'utf8')).not.toMatch(/SERVICE_ROLE/i);
  });
});
