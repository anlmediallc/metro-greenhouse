import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildClearCookies, buildSessionCookies, shouldUseSecureCookies } from '../../lib/auth/cookies';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

const root = path.resolve(__dirname, '../..');
const session = { access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: 1800 };

describe('S5 session cookies', () => {
  it('production and HTTPS requests are always Secure', () => {
    expect(shouldUseSecureCookies('https://example.test/admin/signin/auth/', 'production')).toBe(true);
    expect(shouldUseSecureCookies('http://localhost:3001/x', 'production')).toBe(true);
    expect(shouldUseSecureCookies('https://localhost:3001/x', 'development')).toBe(true);
    expect(shouldUseSecureCookies('http://staging.example.test/x', 'development')).toBe(true);
    expect(shouldUseSecureCookies('not a url', 'development')).toBe(true);
  });

  it('plain-HTTP localhost in development drops only Secure', () => {
    for (const u of ['http://localhost:3001/a', 'http://127.0.0.1:3001/a']) {
      expect(shouldUseSecureCookies(u, 'development')).toBe(false);
    }
    const [a] = buildSessionCookies(session, false);
    expect(a).not.toMatch(/Secure/);
    expect(a).toMatch(/HttpOnly/);
    expect(a).toMatch(/SameSite=Lax/);
  });

  it('auth cookies are HttpOnly, SameSite=Lax and have explicit Max-Age', () => {
    const [access, refresh] = buildSessionCookies(session, true);
    for (const c of [access, refresh]) {
      expect(c).toMatch(/; HttpOnly/);
      expect(c).toMatch(/; SameSite=Lax/);
      expect(c).toMatch(/; Secure/);
      expect(c).toMatch(/; Max-Age=\d+/);
    }
    expect(access).toContain('Max-Age=1800');
    expect(refresh).toContain('Max-Age=604800');
  });

  it('falls back to a one-hour access lifetime for a missing or invalid expires_in', () => {
    expect(buildSessionCookies({ ...session, expires_in: undefined }, true)[0]).toContain('Max-Age=3600');
    expect(buildSessionCookies({ ...session, expires_in: -5 }, true)[0]).toContain('Max-Age=3600');
  });

  it('clearing cookies expires them with matching attributes', () => {
    for (const c of buildClearCookies(true)) {
      expect(c).toMatch(/Max-Age=0/);
      expect(c).toMatch(/HttpOnly/);
      expect(c).toMatch(/Secure/);
    }
    expect(buildClearCookies(false).join(' ')).not.toMatch(/Secure/);
  });

  it('sign-in and sign-out routes use the shared cookie builder and the token is never in the JSON body', () => {
    const signin = readFileSync(path.join(root, 'app/admin/signin/auth/route.ts'), 'utf8');
    expect(signin).toContain('buildSessionCookies');
    expect(signin).toContain('shouldUseSecureCookies(req.url)');
    expect(signin).toMatch(/NextResponse\.json\(\{ success: true \}\)/);
    expect(signin).not.toMatch(/access_token\s*[:}]/);
    expect(readFileSync(path.join(root, 'app/admin/signout/route.ts'), 'utf8')).toContain('shouldUseSecureCookies(req.url)');
  });
});

describe('S1 isolated build directory', () => {
  it('next.config.js reads NEXT_DIST_DIR and defaults to .next, keeping existing options', () => {
    const cfg = readFileSync(path.join(root, 'next.config.js'), 'utf8');
    expect(cfg).toContain("distDir: process.env.NEXT_DIST_DIR || '.next'");
    expect(cfg).toContain('trailingSlash: true');
    expect(cfg).toContain('reactStrictMode: true');
    expect(cfg).toContain('unoptimized: true');
  });

  it('the staging launcher always uses .next-staging and never .next', () => {
    const src = readFileSync(path.join(root, 'scripts/startStaging.mjs'), 'utf8');
    expect(src).toContain("NEXT_DIST_DIR: '.next-staging'");
    expect(src).not.toMatch(/NEXT_DIST_DIR: '\.next'/);
  });

  it('the default scripts do not set NEXT_DIST_DIR, so normal runs use .next', () => {
    const pkg = readFileSync(path.join(root, 'package.json'), 'utf8');
    expect(pkg).not.toContain('NEXT_DIST_DIR');
  });

  it('admin writes remain disabled', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });
});
