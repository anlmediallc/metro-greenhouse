import { NextResponse } from 'next/server';
import { buildClearCookies, REFRESH_COOKIE, buildSessionCookies, shouldUseSecureCookies } from '../../../../lib/auth/cookies';
import { refreshSessionWith, safeAdminPath } from '../../../../lib/auth/session';
import { requireAdmin } from '../../../../lib/auth/server';

export const dynamic = 'force-dynamic';

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

// Used by the admin guard when the access cookie has expired but a refresh cookie exists.
// Every outcome ends in a redirect; the refresh token is rotated by Supabase and the new pair replaces the old cookies.
export async function GET(req: Request) {
  const secure = shouldUseSecureCookies(req.url);
  const signin = () => {
    const res = NextResponse.redirect(new URL('/admin/signin/', req.url), 303);
    for (const c of buildClearCookies(secure)) res.headers.append('Set-Cookie', c);
    return res;
  };

  // This GET rotates tokens, so only same-origin or direct navigations may trigger it (header absent on old browsers).
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return signin();

  const refreshToken = readCookie(req, REFRESH_COOKIE);
  if (!refreshToken) return signin();

  const result = await refreshSessionWith(refreshToken);
  if (!result.ok) {
    // Only a definitive rejection clears the cookies. A transient failure keeps them so a retry can succeed, and
    // a concurrent request that already refreshed is not signed out by this one.
    if (result.reason === 'unavailable') {
      const res = NextResponse.redirect(new URL('/admin/signin/', req.url), 303);
      res.headers.set('Cache-Control', 'no-store');
      return res;
    }
    return signin();
  }
  const session = result.session;

  // Role is re-verified with the new token before any cookie is issued.
  const token = session.access_token;
  try {
    await requireAdmin({ get: () => ({ value: token }) });
  } catch {
    return signin();
  }

  const next = safeAdminPath(new URL(req.url).searchParams.get('next'));
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  for (const c of buildSessionCookies(session, secure)) res.headers.append('Set-Cookie', c);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
