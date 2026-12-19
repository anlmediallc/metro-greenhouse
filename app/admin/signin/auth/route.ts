import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabase } from '../../../../lib/supabaseClient';
import { buildSessionCookies, shouldUseSecureCookies } from '../../../../lib/auth/cookies';
import { isSameOrigin } from '../../../../lib/auth/origin';
import { requireAdmin } from '../../../../lib/auth/server';
import { SIGNIN_FAILED_MESSAGE, SIGNIN_UNAVAILABLE_MESSAGE } from '../../../../lib/auth/messages';

const credentials = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(256) });


const fail = (message: string, status: number) => NextResponse.json({ success: false, error: message }, { status });

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('Request not allowed.', 403);

  let parsed: z.SafeParseReturnType<unknown, z.infer<typeof credentials>>;
  try {
    parsed = credentials.safeParse(await req.json());
  } catch {
    return fail(SIGNIN_FAILED_MESSAGE, 400);
  }
  if (!parsed.success) return fail(SIGNIN_FAILED_MESSAGE, 400);

  let session;
  try {
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.session) {
      // Auth-provider outages (5xx) are reported separately; every credential problem looks the same.
      const status = (error as { status?: number } | null)?.status;
      return status && status >= 500 ? fail(SIGNIN_UNAVAILABLE_MESSAGE, 503) : fail(SIGNIN_FAILED_MESSAGE, 401);
    }
    session = data.session;
  } catch {
    return fail(SIGNIN_UNAVAILABLE_MESSAGE, 503);
  }

  // Only owner/admin/manager may receive admin cookies. Customers get the same generic failure.
  try {
    const token = session.access_token;
    await requireAdmin({ get: () => ({ value: token }) });
  } catch (error) {
    const status = error instanceof Error && 'status' in error ? (error as { status?: number }).status : undefined;
    return status === 401 || status === 403 ? fail(SIGNIN_FAILED_MESSAGE, 401) : fail(SIGNIN_UNAVAILABLE_MESSAGE, 503);
  }

  const res = NextResponse.json({ success: true });
  // HttpOnly session cookies with explicit Max-Age; Secure except on plain-HTTP localhost in development
  for (const c of buildSessionCookies(session, shouldUseSecureCookies(req.url))) res.headers.append('Set-Cookie', c);
  return res;
}
