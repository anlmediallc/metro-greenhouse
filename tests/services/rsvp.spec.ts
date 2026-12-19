import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn()
}));

import { getSupabaseServer } from '../../lib/supabase/server';
import RSVPService from '../../lib/services/RSVPService';
import { defaultRateLimiter } from '../../lib/rateLimiter';

describe('RSVPService RPC flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (defaultRateLimiter && typeof (defaultRateLimiter as any).reset === 'function') (defaultRateLimiter as any).reset();
  });

  it('valid rsvp succeeds', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: '00000000-0000-0000-0000-000000000002', error: null });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(true);
  });

  it('duplicate rsvp returns duplicate error', async () => {
    const rpcErr = { message: 'duplicate_rsvp' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('duplicate');
  });

  it('invalid rsvp fails validation', async () => {
    const res = await RSVPService.create({ name: 'x' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('validation');
  });
});
