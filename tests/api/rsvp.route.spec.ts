import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../lib/services/RSVPService', () => ({
  __esModule: true,
  default: {
    create: vi.fn()
  }
}));

import RSVPService from '../../lib/services/RSVPService';
import { POST } from '../../app/api/rsvps/legacy';

function makeReq(body: any, ip?: string) {
  return new Request('http://localhost/api/rsvps', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': ip ?? '127.0.0.1' } });
}

describe('preserved legacy rsvps handler', () => {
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
    expect(RSVPService.create).not.toHaveBeenCalled();
  });

  it('returns 201 on success', async () => {
    (RSVPService.create as any).mockResolvedValue({ success: true, data: { id: '1' } });
    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
  });

  it('blocks submissions when either configured Supabase URL is staging', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SUPABASE_URL', 'https://production.example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://pwggudotwyjykqsrsslh.supabase.co');

    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ success: false, code: 'staging_writes_disabled' });
    expect(RSVPService.create).not.toHaveBeenCalled();
  });

  it('preserves public submissions when configured for production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SUPABASE_URL', 'https://production.example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://production.example.test');
    (RSVPService.create as any).mockResolvedValue({ success: true, data: { id: '1' } });

    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(201);
    expect(RSVPService.create).toHaveBeenCalledOnce();
  });

  it('returns 404 for not_found', async () => {
    (RSVPService.create as any).mockResolvedValue({ success: false, error: 'event_not_found', code: 'not_found' });
    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(404);
  });

  it('returns 409 for full', async () => {
    (RSVPService.create as any).mockResolvedValue({ success: false, error: 'event_full', code: 'full' });
    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(409);
  });

  it('returns 429 for rate_limited', async () => {
    (RSVPService.create as any).mockResolvedValue({ success: false, error: 'rate_limited', code: 'rate_limited' });
    const res = await POST(makeReq({ eventId: 'e1', name: 'Bob', email: 'b@b.com' }));
    expect(res.status).toBe(429);
  });
});
