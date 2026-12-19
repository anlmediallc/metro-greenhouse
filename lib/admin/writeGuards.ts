// Approved staging project reference. Must stay equal to STAGING_REF in scripts/checkStagingEnv.mjs (a test enforces this).
export const STAGING_PROJECT_REF = 'pwggudotwyjykqsrsslh';

function refFromUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const host = new URL(value).hostname;
    return host.endsWith('.supabase.co') ? host.split('.')[0] : null;
  } catch {
    return null;
  }
}

/**
 * Returns a problem description, or null when every configured Supabase URL points at the approved staging project.
 * Never includes URL or key values in the message.
 */
export function stagingEnvironmentProblem(env: NodeJS.ProcessEnv = process.env): string | null {
  const urls = [env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_URL];
  if (!env.NEXT_PUBLIC_SUPABASE_URL) return 'No Supabase URL is configured.';
  for (const url of urls) {
    if (url && refFromUrl(url) !== STAGING_PROJECT_REF) return 'A Supabase URL does not point at the approved staging project.';
  }
  return null;
}
