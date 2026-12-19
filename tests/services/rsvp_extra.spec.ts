import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn()
}));

import { getSupabaseServer } from '../../lib/supabase/server';
import RSVPService from '../../lib/services/RSVPService';
import { defaultRateLimiter } from '../../lib/rateLimiter';

describe('RSVPService extended RPC flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (defaultRateLimiter && typeof (defaultRateLimiter as any).reset === 'function') (defaultRateLimiter as any).reset();
  });

  it('event not found maps to not_found', async () => {
    const rpcErr = { message: 'event_not_found' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_found');
  });

  it('event deleted maps to not_available', async () => {
    const rpcErr = { message: 'event_deleted' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_available');
  });

  it('event not published maps to not_available', async () => {
    const rpcErr = { message: 'event_not_published' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_available');
  });

  it('event full maps to full', async () => {
    const rpcErr = { message: 'event_full' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('full');
  });

  it('insufficient seats maps to full', async () => {
    const rpcErr = { message: 'not_enough_seats' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com', seats: 10 }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('full');
  });

  it('rate limit rejects with rate_limited', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: '0000', error: null });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const payload = { eventId: 'e1', name: 'Bob', email: 'b@b.com' };
    for (let i = 0; i < 5; i++) await RSVPService.create(payload, '127.0.0.1');
    const res = await RSVPService.create(payload, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('rate_limited');
  });

  it('rpc unexpected maps to db_error', async () => {
    const rpcErr = { message: 'some_db_error' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('db_error');
  });

  it('unexpected exception maps to unexpected', async () => {
    const mockRpc = vi.fn().mockImplementation(() => { throw new Error('boom'); });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await RSVPService.create({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('unexpected');
  });
});
