import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';

const resetPasswordForEmail = vi.fn();
const verifyOtp = vi.fn();
const updateUser = vi.fn();
const signOut = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      resetPasswordForEmail: (...a: unknown[]) => resetPasswordForEmail(...a),
      verifyOtp: (a: unknown) => verifyOtp(a),
      updateUser: (a: unknown) => updateUser(a),
      signOut: (a: unknown) => signOut(a),
    },
  }),
}));
const logged: unknown[][] = [];
vi.mock('../../lib/logger', () => ({ log: (...a: unknown[]) => logged.push(a) }));

import { POST as forgotPost } from '../../app/admin/forgot-password/request/route';
import { FORGOT_PASSWORD_MESSAGE } from '../../lib/auth/messages';
import { POST as resetPost } from '../../app/admin/reset-password/submit/route';
import ResetPasswordPage from '../../app/admin/reset-password/page';
import ForgotPassword from '../../app/admin/forgot-password/page';
import AdminSignIn from '../../app/admin/signin/page';
import ResetPasswordForm from '../../app/admin/reset-password/ResetPasswordForm';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

const root = path.resolve(__dirname, '../..');
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');
const ok = { origin: 'http://localhost:3001', host: 'localhost:3001' };
const post = (url: string, body: unknown) =>
  new Request(`http://localhost:3001${url}`, { method: 'POST', headers: { 'content-type': 'application/json', ...ok }, body: JSON.stringify(body) });
const page = (q: { token_hash?: string; type?: string }) => renderToStaticMarkup(ResetPasswordPage({ searchParams: q }) as never);

beforeEach(() => {
  vi.resetAllMocks();
  logged.length = 0;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://synthetic.example.test';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'synthetic-anon';
});

describe('recovery email compatibility', () => {
  it('Supabase default template (ConfirmationURL) lands on our page without a token_hash query and is refused, not consumed', () => {
    // Default template link -> Supabase /verify -> redirect to redirect_to#access_token=...&type=recovery (fragment, never sent to the server).
    const html = page({ type: undefined });
    expect(html).toContain('invalid or has expired');
    expect(html).not.toContain('<form');
    expect(verifyOtp).not.toHaveBeenCalled();
  });
  it('the documented template (token_hash + type=recovery) renders the new-password form', () => {
    const html = page({ token_hash: 'abcdefgh12345678', type: 'recovery' });
    expect(html).toContain('<form');
    expect(html).toMatch(/autocomplete="new-password"/i);
  });
  it('rejects wrong type values and malformed hashes', () => {
    for (const q of [{ token_hash: 'abcdefgh12345678', type: 'signup' }, { token_hash: 'short', type: 'recovery' }, { token_hash: 'abc defgh12345678', type: 'recovery' }, { token_hash: '<script>alert(1)</script>', type: 'recovery' }]) {
      expect(page(q)).not.toContain('<form');
    }
  });
  it('the recovery token is never embedded as a form action or sent to third parties', () => {
    const html = page({ token_hash: 'abcdefgh12345678', type: 'recovery' });
    expect(html).not.toMatch(/action=/);
    expect(read('app/admin/reset-password/page.tsx')).toContain("referrer: 'no-referrer'");
  });
  it('the docs state the required template', () => {
    const doc = read('docs/staging-admin-auth.md');
    expect(doc).toContain('{{ .TokenHash }}');
    expect(doc).toContain('ConfirmationURL');
  });
});

describe('forgot-password confirmation and failure visibility', () => {
  it('shows the same confirmation when Supabase fails to send, but logs a status-only warning', async () => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error: { message: 'Error sending recovery email for person@example.test', status: 500 } });
    const r = await forgotPost(post('/admin/forgot-password/request/', { email: 'person@example.test' }));
    expect(r.status).toBe(200);
    expect((await r.json()).message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(logged.length).toBe(1);
    const dump = JSON.stringify(logged);
    expect(dump).not.toContain('person@example.test');
    expect(dump).toContain('500');
  });
  it('also logs (without data) when the call throws or the origin is not approved', async () => {
    resetPasswordForEmail.mockRejectedValue(new Error('boom person@example.test'));
    await forgotPost(post('/admin/forgot-password/request/', { email: 'person@example.test' }));
    const evil = new Request('http://localhost:3001/x', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:3001', host: 'localhost:3001' }, body: JSON.stringify({ email: 'person@example.test' }) });
    await forgotPost(evil);
    expect(JSON.stringify(logged)).not.toContain('person@example.test');
    expect(logged.length).toBeGreaterThanOrEqual(1);
  });
});

describe('recovery token handling (mocked)', () => {
  const body = { token_hash: 'abcdefgh12345678', password: 'a-long-synthetic-pass' };
  it('consumes the token exactly once, only on submit, in the order verify, update, global sign-out', async () => {
    const order: string[] = [];
    verifyOtp.mockImplementation(async () => (order.push('verify'), { data: { session: { access_token: 't' } }, error: null }));
    updateUser.mockImplementation(async () => (order.push('update'), { error: null }));
    signOut.mockImplementation(async () => (order.push('signout'), { error: null }));
    expect((await resetPost(post('/admin/reset-password/submit/', body))).status).toBe(200);
    expect(order).toEqual(['verify', 'update', 'signout']);
    expect(signOut).toHaveBeenCalledWith({ scope: 'global' });
  });
  it('never logs or echoes the token or password', async () => {
    verifyOtp.mockResolvedValue({ data: { session: null }, error: { message: 'bad abcdefgh12345678' } });
    const r = await resetPost(post('/admin/reset-password/submit/', body));
    const text = await r.text();
    expect(text).not.toContain(body.token_hash);
    expect(text).not.toContain(body.password);
    expect(JSON.stringify(logged)).not.toContain(body.token_hash);
  });
});

describe('no sensitive logging in auth code', () => {
  it('auth routes and helpers contain no console output', () => {
    for (const f of ['lib/auth/session.ts', 'lib/auth/server.ts', 'lib/auth/cookies.ts', 'lib/auth/origin.ts', 'app/admin/signin/auth/route.ts', 'app/admin/signout/route.ts', 'app/admin/session/refresh/route.ts', 'app/admin/reset-password/submit/route.ts', 'app/admin/forgot-password/request/route.ts']) {
      expect(read(f), f).not.toMatch(/console\.(log|info|warn|error|debug)/);
    }
  });
  it('log calls in auth code never pass tokens, passwords or emails', () => {
    const src = read('app/admin/forgot-password/request/route.ts');
    for (const m of src.matchAll(/log\([^;]*\);/g)) expect(m[0].replace(/'[^']*'/g, '')).not.toMatch(/email|token|password/i);
  });
});

describe('auth page design and accessibility', () => {
  const pages: [string, string][] = [
    ['sign-in', renderToStaticMarkup(createElement(AdminSignIn))],
    ['forgot', renderToStaticMarkup(createElement(ForgotPassword))],
    ['reset', renderToStaticMarkup(createElement(ResetPasswordForm, { tokenHash: 'abcdefgh12345678' }))],
  ];
  it.each(pages)('%s: every input has a label, an autocomplete hint and uses brand tokens', (_n, html) => {
    const inputs = [...html.matchAll(/<input[^>]*>/g)].map((m) => m[0]);
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) {
      const id = /id="([^"]+)"/.exec(input)?.[1];
      expect(id).toBeTruthy();
      expect(html).toContain(`for="${id}"`);
      expect(input).toMatch(/autoComplete="(username|current-password|email|new-password)"/i);
    }
    expect(html).toContain('bg-brass');
  });
  it('shell uses the forest background, red brand accent, white text and a single h1 with a main landmark', () => {
    const html = pages[0][1];
    expect(html).toContain('bg-obsidian');
    expect(html).toContain('border-t-greenhouseRed');
    expect(html).toContain('text-ivory');
    expect(html.match(/<h1/g)?.length).toBe(1);
    expect(html).toContain('<main');
    expect(html).toContain('max-w-md');
    expect(html).toContain('px-4');
  });
  it('sign-in keeps the same endpoint and the forgot-password link', () => {
    const src = read('app/admin/signin/page.tsx');
    expect(src).toContain("fetch('/admin/signin/auth'");
    expect(renderToStaticMarkup(createElement(AdminSignIn))).toContain('href="/admin/forgot-password/"');
    expect(src).toContain("window.location.href = '/admin'");
  });
  it('forms validate client-side and expose errors through aria', () => {
    expect(read('components/admin/AuthUi.tsx')).toMatch(/aria-invalid/);
    expect(read('components/admin/AuthUi.tsx')).toMatch(/role=\{kind === 'error' \? 'alert' : 'status'\}/);
    expect(read('app/admin/reset-password/ResetPasswordForm.tsx')).toContain('Passwords do not match.');
  });
});

describe('Next.js route module exports', () => {
  it('every app route file exports only handlers and route config (extra exports break next build)', async () => {
    const { readdirSync, statSync } = await import('node:fs');
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : [f]; });
    const allowed = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'dynamic', 'dynamicParams', 'revalidate', 'fetchCache', 'runtime', 'preferredRegion', 'maxDuration', 'generateStaticParams']);
    for (const f of walk(path.join(root, 'app')).filter((x) => /[\\/]route\.ts$/.test(x))) {
      const names = [...readFileSync(f, 'utf8').matchAll(/^export\s+(?:async\s+)?(?:const|function|let)\s+(\w+)/gm)].map((m) => m[1]);
      for (const n of names) expect(allowed.has(n), path.relative(root, f) + ' exports ' + n).toBe(true);
    }
  });
});

describe('guards and writes unchanged', () => {
  it('admin writes stay disabled', () => expect(ADMIN_WRITES_ENABLED).toBe(false));
  it('auth pages do not import the Supabase client or service-role key', () => {
    for (const f of ['app/admin/signin/page.tsx', 'app/admin/forgot-password/page.tsx', 'app/admin/reset-password/page.tsx', 'app/admin/reset-password/ResetPasswordForm.tsx', 'components/admin/AuthUi.tsx']) {
      expect(read(f), f).not.toMatch(/supabase|SERVICE_ROLE/i);
    }
  });
});
