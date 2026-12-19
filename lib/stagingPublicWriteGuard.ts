import { NextResponse } from 'next/server';
import { STAGING_PROJECT_REF } from './admin/writeGuards';

export const STAGING_PUBLIC_WRITES_ENABLED = false as boolean;

function isStagingUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    return new URL(value).hostname === `${STAGING_PROJECT_REF}.supabase.co`;
  } catch {
    return false;
  }
}

export function stagingPublicWriteBlockedResponse(
  env: NodeJS.ProcessEnv = process.env,
): NextResponse | null {
  if (
    STAGING_PUBLIC_WRITES_ENABLED ||
    ![env.SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_URL].some(isStagingUrl)
  ) {
    return null;
  }

  return NextResponse.json(
    {
      success: false,
      error: 'Public submissions are disabled for the staging project.',
      code: 'staging_writes_disabled',
    },
    { status: 403 },
  );
}
