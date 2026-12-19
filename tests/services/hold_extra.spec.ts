import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn()
}));

import { getSupabaseServer } from '../../lib/supabase/server';
import HoldService from '../../lib/services/HoldService';
import { defaultRateLimiter } from '../../lib/rateLimiter';
import * as logger from '../../lib/logger';

describe('HoldService extended RPC flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (defaultRateLimiter && typeof (defaultRateLimiter as any).reset === 'function') (defaultRateLimiter as any).reset();
  });

  it('product not found maps to not_found', async () => {
    const rpcErr = { message: 'product_not_found' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_found');
  });

  it('product deleted maps to not_available', async () => {
    const rpcErr = { message: 'product_deleted' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_available');
  });

  it('product not published maps to not_available', async () => {
    const rpcErr = { message: 'product_not_published' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_available');
  });

  it('product unavailable maps to not_available', async () => {
    const rpcErr = { message: 'product_unavailable' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('not_available');
  });

  it('rate limit rejects with rate_limited', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: '0000', error: null });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    // trigger rate limit
    const payload = { productId: 'p1', name: 'Bob', email: 'b@b.com' };
    for (let i = 0; i < 5; i++) await HoldService.create(payload, '127.0.0.1');
    const res = await HoldService.create(payload, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('rate_limited');
  });

  it('rpc/database unexpected error maps to db_error', async () => {
    const rpcErr = { message: 'some_unknown_db_error' };
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: rpcErr });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('db_error');
  });

  it('unexpected exception maps to unexpected', async () => {
    const mockRpc = vi.fn().mockImplementation(() => { throw new Error('boom'); });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const res = await HoldService.create({ productId: 'p1', name: 'Bob', email: 'b@b.com' }, '127.0.0.1');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('unexpected');
  });

  it('logs do not contain raw PII', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: '0000', error: null });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
    const spyWarn = vi.spyOn(console, 'warn');
    const spyLog = vi.spyOn(console, 'log');
    await HoldService.create({ productId: 'p1', name: 'Bob', email: 'bob@example.com', phone: '555-1234', notes: 'note' }, '127.0.0.1');
    // Ensure the log outputs were called and do not include raw email/phone/notes
    expect(spyLog.mock.calls.length + spyWarn.mock.calls.length).toBeGreaterThan(0);
    const all = [...spyLog.mock.calls.flat(), ...spyWarn.mock.calls.flat()].join(' ');
    expect(all).not.toContain('bob@example.com');
    expect(all).not.toContain('555-1234');
    expect(all).not.toContain('note');
    spyWarn.mockRestore();
    spyLog.mockRestore();
  });
});
