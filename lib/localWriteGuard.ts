import { NextResponse } from 'next/server';

// Only `next dev` sets NODE_ENV=development; production builds and tests do not.
export function localWriteBlockedResponse(): NextResponse | null {
  if (process.env.NODE_ENV !== 'development') return null;
  return NextResponse.json(
    {
      success: false,
      error: 'Writes are disabled in local development to protect the live database.',
      code: 'local_writes_disabled',
    },
    { status: 403 },
  );
}
