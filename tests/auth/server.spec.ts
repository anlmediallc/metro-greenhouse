import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import * as auth from '../../lib/auth/server';

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}));

type ProfileFixture = { id: string; display_name: string | null; role: string };

function mockSupabase(options: {
  profile?: ProfileFixture | null;
  authError?: { status: number };
  profileError?: boolean;
}) {
  const profile = options.profile ?? null;
  const userId = profile?.id ?? 'user-1';
  vi.mocked(createClient).mockReturnValue({
    auth: {
      getUser: async () => ({
        data: { user: options.authError ? null : { id: userId } },
        error: options.authError ? { status: options.authError.status } : null,
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: profile,
            error: options.profileError ? { message: 'lookup failed' } : null,
          }),
        }),
      }),
    }),
  } as never);
}

describe('auth server utilities', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('creates the request client with the public anon key and session token', async () => {
    const cookies = { get: () => ({ value: 'token' }) };
    mockSupabase({ profile: { id: 'user-1', display_name: 'V', role: 'admin' } });

    await auth.createSupabaseClientForRequest(cookies);
    expect(createClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'test-anon-key',
      expect.objectContaining({
        global: { headers: { Authorization: 'Bearer token' } },
      }),
    );
  });

  it('throws a safe configuration error when credentials are missing', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    const cookies = { get: () => ({ value: 'token' }) };

    await expect(auth.createSupabaseClientForRequest(cookies)).rejects.toThrow(
      'Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or NEXT_PUBLIC_SUPABASE_ANON_KEY',
    );
    expect(createClient).not.toHaveBeenCalled();
  });

  it('returns null when there is no access token', async () => {
    const cookies = { get: () => undefined };

    await expect(auth.getCurrentProfile(cookies)).resolves.toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });

  it('returns a profile associated with the verified user', async () => {
    const cookies = { get: () => ({ value: 'token' }) };
    mockSupabase({ profile: { id: 'user-1', display_name: 'V', role: 'admin' } });

    await expect(auth.getCurrentProfile(cookies)).resolves.toEqual({
      id: 'user-1',
      display_name: 'V',
      role: 'admin',
    });
  });

  it('rejects unauthenticated users', async () => {
    const cookies = { get: () => undefined };
    await expect(auth.requireAdmin(cookies)).rejects.toMatchObject({ status: 401 });
  });

  it('rejects authenticated users without an allowed admin role', async () => {
    const cookies = { get: () => ({ value: 'token' }) };
    mockSupabase({ profile: { id: 'user-1', display_name: null, role: 'customer' } });

    await expect(auth.requireAdmin(cookies)).rejects.toMatchObject({ status: 403 });
  });

  it.each([401, 403])('rejects an expired or invalid session (%i)', async (status) => {
    const cookies = { get: () => ({ value: 'expired-token' }) };
    mockSupabase({ authError: { status } });

    await expect(auth.requireAdmin(cookies)).rejects.toMatchObject({ status: 401 });
  });

  it('allows admins, owners, and managers', async () => {
    const cookies = { get: () => ({ value: 'token' }) };
    mockSupabase({ profile: { id: 'user-1', display_name: null, role: 'owner' } });

    await expect(auth.requireAdmin(cookies)).resolves.toMatchObject({ role: 'owner' });
  });

  it('does not hide profile lookup failures', async () => {
    const cookies = { get: () => ({ value: 'token' }) };
    mockSupabase({ profileError: true });

    await expect(auth.getCurrentProfile(cookies)).rejects.toThrow(
      'Unable to load the current user profile',
    );
  });

  it('clears existing session cookies', () => {
    expect(auth.clearSessionHeaders()).toEqual([
      expect.stringContaining('sb-access-token=;'),
      expect.stringContaining('sb-refresh-token=;'),
    ]);
  });
});
