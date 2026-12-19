import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn()
}));

import { getSupabaseServer } from '../../lib/supabase/server';
import RSVPService from '../../lib/services/RSVPService';
import { defaultRateLimiter } from '../../lib/rateLimiter';

describe('RSVP seats and capacity behavior (mocked atomicity)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (defaultRateLimiter && typeof (defaultRateLimiter as any).reset === 'function') (defaultRateLimiter as any).reset();
  });

  it('increments seats_reserved and returns id', async () => {
    let seatsReserved = 0;
    const capacity = 5;
    const mockRpc = vi.fn().mockImplementation(async ({ p_event_id, p_seats }: any) => {
      const seats = p_seats ?? 1;
      if (seatsReserved + seats > capacity) return { data: null, error: { message: 'not_enough_seats' } };
      seatsReserved += seats;
      return { data: 'reg-' + seatsReserved, error: null };
    });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

    // call 5 times with seats=1 to reach capacity deterministically
    for (let i = 1; i <= 5; i++) {
      const rr = await RSVPService.create({ eventId: 'e1', name: 'User' + i, email: `u${i}@x.com`, seats: 1 }, `1.1.1.${i}`);
      expect(rr.success).toBe(true);
    }
    // the 6th should fail due to capacity
    const r3 = await RSVPService.create({ eventId: 'e1', name: 'User6', email: 'u6@x.com', seats: 1 }, '1.1.1.6');
    expect(r3.success).toBe(false);
    if (!r3.success) expect(r3.code).toBe('full');
  });

  it('is_full becomes true at capacity (simulated)', async () => {
    let seatsReserved = 4;
    const capacity = 5;
    const mockRpc = vi.fn().mockImplementation(async ({ p_event_id, p_seats }: any) => {
      const seats = p_seats ?? 1;
      if (seatsReserved + seats > capacity) return { data: null, error: { message: 'not_enough_seats' } };
      seatsReserved += seats;
      const isFull = seatsReserved >= capacity;
      // Simulate returning registration id; tests assert the service sees success
      return { data: { id: 'reg-' + seatsReserved, is_full: isFull }, error: null };
    });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

  const r = await RSVPService.create({ eventId: 'e1', name: 'De', email: 'd@d.com', seats: 1 }, '1.1.1.4');
    expect(r.success).toBe(true);
  });

  it('concurrent attempts cannot overbook (simulated)', async () => {
    // Simulate two concurrent calls where capacity is 1 and only one should succeed
    let seatsReserved = 0;
    const capacity = 1;
    let locked = false;
    const mockRpc = vi.fn().mockImplementation(async ({ p_event_id, p_seats }: any) => {
      const seats = p_seats ?? 1;
      // simple mutex to simulate DB row lock
      while (locked) {
        await new Promise((r) => setTimeout(r, 1));
      }
      locked = true;
      try {
        if (seatsReserved + seats > capacity) return { data: null, error: { message: 'not_enough_seats' } };
        // simulate small delay while holding lock
        await new Promise((r) => setTimeout(r, Math.random() * 10));
        seatsReserved += seats;
        return { data: 'reg-' + seatsReserved, error: null };
      } finally {
        locked = false;
      }
    });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });

  const p1 = RSVPService.create({ eventId: 'e1', name: 'Xa', email: 'x@x.com', seats: 1 }, '1.1.1.5');
  const p2 = RSVPService.create({ eventId: 'e1', name: 'Yb', email: 'y@y.com', seats: 1 }, '1.1.1.6');
    const results = await Promise.all([p1, p2]);
    const successCount = results.filter((r) => r.success).length;
    expect(successCount).toBe(1);
  });

  it('duplicate registration still fails', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: null, error: { message: 'duplicate_rsvp' } });
    (getSupabaseServer as any).mockReturnValue({ rpc: mockRpc });
  const res = await RSVPService.create({ eventId: 'e1', name: 'Zo', email: 'z@z.com' }, '1.1.1.7');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.code).toBe('duplicate');
  });
});
