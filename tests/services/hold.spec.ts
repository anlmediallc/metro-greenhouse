import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn()
}));

import { getSupabaseServer } from '../../lib/supabase/server';
import HoldService from '../../lib/services/HoldService';
import { defaultRateLimiter } from '../../lib/rateLimiter';

describe('HoldService RPC flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (defaultRateLimiter && typeof (defaultRateLimiter as any).reset === 'function') (defaultRateLimiter as any).reset();
  });

  it('valid hold succeeds', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: '00000000-0000-0000-0000-000000000001', error: null });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

    const res = await HoldService.create({ productId: 'p1', name: 'Alice', email: 'a@b.com' }, '127.0.0.1');
    expect(res.success).toBe(true);
  });

  it('duplicate hold returns duplicate error', async () => {
    const rpcErr = { message: 'duplicate_hold' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

    const res = await HoldService.create({ productId: 'p1', name: 'Alice', email: 'a@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('duplicate');
  });

  it('invalid hold fails validation', async () => {
    const res = await HoldService.create({ name: 'x' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('validation');
  });
});
