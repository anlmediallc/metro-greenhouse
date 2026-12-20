import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../lib/services/HoldService', () => ({
  __esModule: true,
  default: {
    create: vi.fn()
  }
}));

import HoldService from '../../lib/services/HoldService';
import { POST } from '../../app/api/holds/legacy';

function makeReq(body: any, ip?: string) {
  return new Request('http://localhost/api/holds', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': ip ?? '127.0.0.1' } });
}

describe('preserved legacy holds handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('still blocks local development in the preserved handler', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const res = await POST(makeReq({}));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'local_writes_disabled' });
    expect(HoldService.create).not.toHaveBeenCalled();
  });

  it('returns 201 on success', async () => {
    (HoldService.create as any).mockResolvedValue({ success: true, data: { id: '1' } });
    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
    expect(json.data).toBeDefined();
  });

  it('blocks submissions when either configured Supabase URL is staging', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SUPABASE_URL', 'https://pwggudotwyjykqsrsslh.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.example.test');

    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ success: false, code: 'staging_writes_disabled' });
    expect(HoldService.create).not.toHaveBeenCalled();
  });

  it('preserves public submissions when configured for production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SUPABASE_URL', 'https://production.example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.example.test');
    (HoldService.create as any).mockResolvedValue({ success: true, data: { id: '1' } });

    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(201);
    expect(HoldService.create).toHaveBeenCalledOnce();
  });

  it('returns 400 on validation', async () => {
    (HoldService.create as any).mockResolvedValue({ success: false, error: 'validation failed', code: 'validation', fieldErrors: { name: { _errors: ['Required'] } } });
    const res = await POST(makeReq({ name: 'x' }));
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.fieldErrors).toBeDefined();
  });

  it('returns 404 for not_found', async () => {
    (HoldService.create as any).mockResolvedValue({ success: false, error: 'product_not_found', code: 'not_found' });
    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(404);
  });

  it('returns 409 for duplicate', async () => {
    (HoldService.create as any).mockResolvedValue({ success: false, error: 'duplicate_hold', code: 'duplicate' });
    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(409);
  });

  it('returns 429 for rate_limited', async () => {
    (HoldService.create as any).mockResolvedValue({ success: false, error: 'rate_limited', code: 'rate_limited' });
    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(429);
  });

  it('returns 500 for db_error', async () => {
    (HoldService.create as any).mockResolvedValue({ success: false, error: 'db_error', code: 'db_error' });
    const res = await POST(makeReq({ productId: 'p1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(500);
  });
});
