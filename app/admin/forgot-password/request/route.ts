import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FORGOT_PASSWORD_MESSAGE } from '../../../../lib/auth/messages';
import { isSameOrigin } from '../../../../lib/auth/origin';
import { log } from '../../../../lib/logger';
import { buildRecoveryRedirect, createAnonAuthClient } from '../../../../lib/auth/session';

export const dynamic = 'force-dynamic';

const schema = z.object({ email: z.string().trim().email().max(254) });

// The response never depends on whether the account exists, the email was sent, or the provider failed,
// so this route cannot be used to discover which emails are staff accounts. Failures are logged server-side
// with a status code only (never the email address), so the operator can still see that sending is failing.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ success: false, error: 'Request not allowed.' }, { status: 403 });

  let parsed;
  try {
    parsed = schema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ success: false, error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ success: false, error: 'Enter a valid email address.' }, { status: 400 });

  // Fails closed: with no approved origin the reset email is not requested at all.
  const redirectTo = buildRecoveryRedirect(req);
  if (!redirectTo) {
    log('warn', 'Password reset not requested: origin not approved');
  } else {
    try {
      const { error } = await createAnonAuthClient().auth.resetPasswordForEmail(parsed.data.email, { redirectTo });
      if (error) log('warn', 'Password reset email request failed', { status: (error as { status?: number }).status ?? null });
    } catch {
      log('warn', 'Password reset email request errored');
    }
  }
  return NextResponse.json({ success: true, message: FORGOT_PASSWORD_MESSAGE });
}
