// Origins explicitly approved by the operator through ADMIN_ALLOWED_ORIGINS (comma-separated).
// https only; http is accepted for localhost outside production.
export function configuredAdminOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  return (env.ADMIN_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .flatMap((o) => {
      try {
        const u = new URL(o);
        const isLocal = ['localhost', '127.0.0.1'].includes(u.hostname);
        if (u.protocol !== 'https:' && !(isLocal && env.NODE_ENV !== 'production')) return [];
        return [u.origin];
      } catch {
        return [];
      }
    });
}

// Same-origin check for cookie-authenticated POST routes. Browsers always send Origin on cross-site POSTs.
// X-Forwarded-Host is deliberately ignored because any client can set it. The Origin must match the Host header
// the server received (a browser page on another site cannot change it), or be an operator-approved origin
// (needed only if a proxy rewrites Host).
export function isSameOrigin(req: { headers: { get(name: string): string | null } }, env: NodeJS.ProcessEnv = process.env): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && env.NODE_ENV !== 'production')) return false;
  if (configuredAdminOrigins(env).includes(parsed.origin)) return true;
  const host = req.headers.get('host');
  return !!host && parsed.host.toLowerCase() === host.trim().toLowerCase();
}
