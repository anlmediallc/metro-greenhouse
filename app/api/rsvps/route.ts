import { NextResponse } from 'next/server';
import RSVPService from '../../../lib/services/RSVPService';
import { localWriteBlockedResponse } from '../../../lib/localWriteGuard';
import { stagingPublicWriteBlockedResponse } from '../../../lib/stagingPublicWriteGuard';

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.json(
      { success: false, error: 'RSVP submissions are disabled in local development.', code: 'local_writes_disabled' },
      { status: 403 },
    );
  }
  const blocked = localWriteBlockedResponse();
  if (blocked) return blocked;
  const stagingBlocked = stagingPublicWriteBlockedResponse();
  if (stagingBlocked) return stagingBlocked;
  const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? 'unknown';
  const body = await req.json();
  const res = await RSVPService.create(body, ip);
  if (!res.success) {
    const code = res.code ?? 'error';
    let status = 400;
    if (code === 'not_found') status = 404;
    else if (code === 'duplicate') status = 409;
    else if (code === 'full') status = 409;
    else if (code === 'rate_limited') status = 429;
    else if (code === 'db_error' || code === 'unexpected') status = 500;
  const payload: Record<string, unknown> = { success: false, error: res.error, code };
  if ((res as { fieldErrors?: unknown }).fieldErrors) (payload as { fieldErrors?: unknown }).fieldErrors = (res as { fieldErrors?: unknown }).fieldErrors;
  return NextResponse.json(payload, { status });
  }
  return NextResponse.json({ success: true, message: 'RSVP created', data: res.data }, { status: 201 });
}
