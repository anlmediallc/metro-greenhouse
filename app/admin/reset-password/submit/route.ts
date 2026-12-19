import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildClearCookies, shouldUseSecureCookies } from '../../../../lib/auth/cookies';
import { MIN_PASSWORD_LENGTH, RESET_INVALID_LINK_MESSAGE, RESET_REJECTED_MESSAGE, RESET_REVOKE_FAILED_MESSAGE, RESET_UNAVAILABLE_MESSAGE } from '../../../../lib/auth/messages';
import { isSameOrigin } from '../../../../lib/auth/origin';
import { createAnonAuthClient } from '../../../../lib/auth/session';

export const dynamic = 'force-dynamic';


const schema = z.object({
  token_hash: z.string().regex(/^[A-Za-z0-9_\-]{8,512}$/),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(128),
});

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

// The one-time token is only consumed here, on an explicit POST from the form, so email link scanners that merely
// fetch the page cannot burn it. No session cookies are issued; the user must sign in with the new password.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('Request not allowed.', 403);

  let parsed;
  try {
    parsed = schema.safeParse(await req.json());
  } catch {
    return fail(RESET_INVALID_LINK_MESSAGE, 400);
  }
  if (!parsed.success) {
    const short = parsed.error.issues.some((i) => i.path[0] === 'password');
    return fail(short ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : RESET_INVALID_LINK_MESSAGE, 400);
  }

  try {
    const client = createAnonAuthClient();
    const verified = await client.auth.verifyOtp({ token_hash: parsed.data.token_hash, type: 'recovery' });
    const accessToken = verified.data.session?.access_token;
    if (verified.error || !accessToken) return fail(RESET_INVALID_LINK_MESSAGE, 400);

    const updated = await client.auth.updateUser({ password: parsed.data.password });
    if (updated.error) return fail(RESET_REJECTED_MESSAGE, 400);

    // A reset must end every existing session for that user, including any stolen one.
    const revoked = await client.auth.signOut({ scope: 'global' });
    if (revoked.error) return fail(RESET_REVOKE_FAILED_MESSAGE, 502);

    const res = NextResponse.json({ success: true });
    for (const c of buildClearCookies(shouldUseSecureCookies(req.url))) res.headers.append('Set-Cookie', c);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch {
    return fail(RESET_UNAVAILABLE_MESSAGE, 503);
  }
}
