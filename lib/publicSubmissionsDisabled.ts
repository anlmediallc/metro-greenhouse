import { NextResponse } from 'next/server';

export function publicSubmissionsDisabledResponse() {
  return NextResponse.json(
    { success: false, error: 'Public submissions are disabled during the inspection preview.', code: 'public_submissions_disabled' },
    { status: 503 },
  );
}
