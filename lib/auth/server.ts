import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { buildClearCookies } from './cookies';

type Profile = { id: string; display_name?: string | null; role: string };
type CookieStore = { get: (name: string) => { value?: string } | undefined };

function getTokenFromCookies(cookies: CookieStore) {
  return cookies.get('sb-access-token')?.value;
}

export async function createSupabaseClientForRequest(cookies: CookieStore): Promise<SupabaseClient> {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }

  const token = getTokenFromCookies(cookies);
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: token ? `Bearer ${token}` : '' } }
  });
}

export async function getCurrentProfile(cookies: CookieStore): Promise<Profile | null> {
  const token = getTokenFromCookies(cookies);
  if (!token) return null;

  const sb = await createSupabaseClientForRequest(cookies);
  const { data: authData, error: authError } = await sb.auth.getUser(token);
  if (authError) {
    if (authError.status === 401 || authError.status === 403) return null;
    throw new Error('Unable to verify the current Supabase session');
  }
  if (!authData.user) return null;

  const { data, error } = await sb
    .from('profiles')
    .select('id,display_name,role')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (error) {
    throw new Error('Unable to load the current user profile');
  }
  if (!data) return null;
  return data as Profile;
}

export async function requireRole(cookies: CookieStore, roles: string[]) {
  const profile = await getCurrentProfile(cookies);
  if (!profile) {
    const err = new Error('Unauthenticated') as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  if (!roles.includes(profile.role)) {
    const err = new Error('Forbidden') as Error & { status?: number };
    err.status = 403;
    throw err;
  }
  return profile;
}

export async function requireAdmin(cookies: CookieStore) {
  return requireRole(cookies, ['admin', 'owner', 'manager']);
}

// Clear session by returning Set-Cookie header values or helper consumer can clear cookies in route
export function clearSessionHeaders(secure = true) {
  return buildClearCookies(secure);
}

const serverAuth = {
  getCurrentProfile,
  requireRole,
  requireAdmin,
  clearSessionHeaders
};

export default serverAuth;
