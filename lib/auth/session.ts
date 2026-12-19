import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { configuredAdminOrigins, isSameOrigin } from './origin';

// Fresh, stateless anon client per call. Never the service-role key, and never a shared module-level client.
export function createAnonAuthClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error('Supabase auth is not configured');
  return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export type RefreshedSession = { access_token: string; refresh_token: string; expires_in?: number };
export type RefreshResult = { ok: true; session: RefreshedSession } | { ok: false; reason: 'invalid' | 'unavailable' };

// 4xx means Supabase rejected the token (expired, revoked, reused). 429, 5xx and network errors are transient, so
// the caller must not treat them as proof that the session is dead.
function classifyAuthError(error: unknown): 'invalid' | 'unavailable' {
  const status = (error as { status?: number } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 && status !== 429 ? 'invalid' : 'unavailable';
}

// Refresh tokens rotate, so parallel requests carrying the same token (page + prefetches) would race and the loser
// would be treated as a failure. Requests in this process share one in-flight refresh per token (only a hash is kept
// as the key). Across server instances Supabase's refresh-token reuse interval is what absorbs the race.
const inflight = new Map<string, Promise<RefreshResult>>();

async function doRefresh(refreshToken: string, client?: Pick<SupabaseClient, 'auth'>): Promise<RefreshResult> {
  try {
    const { data, error } = await (client ?? createAnonAuthClient()).auth.refreshSession({ refresh_token: refreshToken });
    if (error) return { ok: false, reason: classifyAuthError(error) };
    if (!data.session?.access_token || !data.session.refresh_token) return { ok: false, reason: 'invalid' };
    const { access_token, refresh_token, expires_in } = data.session;
    return { ok: true, session: { access_token, refresh_token, expires_in } };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Exchanges a refresh token for a new session. Never throws and never logs token values. */
export function refreshSessionWith(refreshToken: string, client?: Pick<SupabaseClient, 'auth'>): Promise<RefreshResult> {
  if (!refreshToken || refreshToken.length > 4096) return Promise.resolve({ ok: false, reason: 'invalid' });
  const key = createHash('sha256').update(refreshToken).digest('hex');
  const existing = inflight.get(key);
  if (existing) return existing;
  const promise = doRefresh(refreshToken, client).finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

/**
 * Revokes a session with the public auth.signOut({ scope }) API. The session is first loaded into a throwaway,
 * non-persisting client with setSession (or refreshSession when only the refresh token is left); signOut then ends
 * it at Supabase using the user's own session. The admin namespace and the service-role key are never used.
 * 'local' ends only this session; 'global' ends every session for the user.
 * Returns true when the session is revoked or was already invalid, and false when it could not be revoked
 * (transient error, or no refresh token to load a session with).
 */
export async function revokeSession(
  tokens: { accessToken?: string; refreshToken?: string },
  scope: 'local' | 'global' = 'local',
  client?: Pick<SupabaseClient, 'auth'>,
): Promise<boolean> {
  const { accessToken, refreshToken } = tokens;
  if (!accessToken && !refreshToken) return true;
  if (!refreshToken) return false;
  try {
    const c = client ?? createAnonAuthClient();
    const loaded = accessToken
      ? await c.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      : await c.auth.refreshSession({ refresh_token: refreshToken });
    if (loaded.error || !loaded.data.session) return classifyAuthError(loaded.error) === 'invalid';
    const { error } = await c.auth.signOut({ scope });
    return !error;
  } catch {
    return false;
  }
}
/** Only same-site /admin paths are allowed as post-refresh destinations. */
export function safeAdminPath(value: string | null | undefined, fallback = '/admin/'): string {
  if (!value || value.length > 200) return fallback;
  if (!/^\/admin(\/[A-Za-z0-9._~\-\/\[\]]*)?$/.test(value)) return fallback;
  if (value.includes('//') || value.includes('..') || value.startsWith('/admin/session/')) return fallback;
  return value;
}

/** Origins that may appear in password-reset links: ADMIN_ALLOWED_ORIGINS plus localhost outside production. */
export function getAllowedAdminOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const local =
    env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001'];
  return [...new Set([...configuredAdminOrigins(env), ...local])];
}
/**
 * Builds the password-reset redirect. Returns null (so no email is requested) unless the request is same-origin
 * AND its origin is on the approved list, so attacker-chosen hosts can never appear in a reset link.
 */
export function buildRecoveryRedirect(req: Request, env: NodeJS.ProcessEnv = process.env): string | null {
  if (!isSameOrigin(req, env)) return null;
  const origin = new URL(req.headers.get('origin') as string).origin;
  return getAllowedAdminOrigins(env).includes(origin) ? `${origin}/admin/reset-password/` : null;
}
