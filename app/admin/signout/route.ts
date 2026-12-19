import { NextResponse } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, shouldUseSecureCookies } from '../../../lib/auth/cookies';
import { isSameOrigin } from '../../../lib/auth/origin';
import { clearSessionHeaders } from '../../../lib/auth/server';
import { revokeSession } from '../../../lib/auth/session';

export const dynamic = 'force-dynamic';

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

// POST only (a link or image cannot sign anyone out). The session is revoked at Supabase first, then the
// cookies are cleared whether or not revocation succeeded, so the browser is always signed out.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ success: false, error: 'Request not allowed.' }, { status: 403 });

  await revokeSession({ accessToken: readCookie(req, ACCESS_COOKIE), refreshToken: readCookie(req, REFRESH_COOKIE) }, 'local');

  const res = NextResponse.redirect(new URL('/admin/signin/', req.url), 303);
  for (const h of clearSessionHeaders(shouldUseSecureCookies(req.url))) res.headers.append('Set-Cookie', h);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
