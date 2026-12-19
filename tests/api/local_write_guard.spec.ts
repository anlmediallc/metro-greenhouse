import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../lib/services/HoldService', () => ({
  __esModule: true,
  default: { create: vi.fn() },
}));
vi.mock('../../lib/services/RSVPService', () => ({
  __esModule: true,
  default: { create: vi.fn() },
}));
vi.mock('../../lib/services/db', () => ({
  getSupabaseClient: vi.fn(),
  default: vi.fn(),
}));
vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn(),
}));

import HoldService from '../../lib/services/HoldService';
import RSVPService from '../../lib/services/RSVPService';
import { POST as postHold } from '../../app/api/holds/route';
import { POST as postRsvp } from '../../app/api/rsvps/route';

const mkReq = (path: string) =>
  new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Bob', email: 'b@b.com' }),
    headers: { 'x-forwarded-for': '127.0.0.1' },
  });

describe('local development write guard', () => {
  const original = process.env.NODE_ENV;
  const env = process.env as Record<string, string | undefined>;

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    env.NODE_ENV = original;
  });

  it.each([
    ['holds', postHold, HoldService],
    ['rsvps', postRsvp, RSVPService],
  ] as const)('POST /api/%s is rejected in development before any service call', async (path, handler, service) => {
    env.NODE_ENV = 'development';
    const res = await handler(mkReq(path));
    const json = await res.json();
    expect(res.status).toBe(403);
    expect(json.code).toBe('local_writes_disabled');
    expect(service.create).not.toHaveBeenCalled();
  });

  it.each([
    ['holds', postHold, HoldService],
    ['rsvps', postRsvp, RSVPService],
  ] as const)('POST /api/%s behaves normally in production', async (path, handler, service) => {
    env.NODE_ENV = 'production';
    (service.create as any).mockResolvedValue({ success: true, data: { id: '1' } });
    const res = await handler(mkReq(path));
    expect(res.status).toBe(201);
    expect(service.create).toHaveBeenCalledTimes(1);
  });
});
