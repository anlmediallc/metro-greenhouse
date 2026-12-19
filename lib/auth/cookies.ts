// Session cookie attributes for the admin sign-in. Tokens are always HttpOnly so client JavaScript never sees them.
export const ACCESS_COOKIE = 'sb-access-token';
export const REFRESH_COOKIE = 'sb-refresh-token';
const DEFAULT_ACCESS_MAX_AGE = 60 * 60;
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Secure is dropped only for plain-HTTP localhost outside production builds; everything else stays Secure.
export function shouldUseSecureCookies(requestUrl: string, nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  if (nodeEnv === 'production') return true;
  try {
    const url = new URL(requestUrl);
    return !(url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
  } catch {
    return true;
  }
}

function build(name: string, value: string, maxAge: number, secure: boolean) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export function buildSessionCookies(
  session: { access_token: string; refresh_token: string; expires_in?: number },
  secure: boolean,
): string[] {
  const accessAge =
    Number.isFinite(session.expires_in) && (session.expires_in as number) > 0
      ? Math.floor(session.expires_in as number)
      : DEFAULT_ACCESS_MAX_AGE;
  return [
    build(ACCESS_COOKIE, session.access_token, accessAge, secure),
    build(REFRESH_COOKIE, session.refresh_token, REFRESH_MAX_AGE, secure),
  ];
}

export function buildClearCookies(secure: boolean): string[] {
  return [build(ACCESS_COOKIE, '', 0, secure), build(REFRESH_COOKIE, '', 0, secure)];
}
