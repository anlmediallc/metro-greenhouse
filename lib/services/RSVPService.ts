import RSVPSchema, { RSVPInput } from '../schemas/rsvp';
import { getSupabaseServer } from '../supabase/server';
import { log } from '../logger';
import { defaultRateLimiter } from '../rateLimiter';

export type ServiceResult<T> = { success: true; data: T } | { success: false; error: string; code?: string; fieldErrors?: unknown };

export class RSVPService {
  static async create(input: unknown, ip?: string): Promise<ServiceResult<{ id: string }>> {
    const parse = RSVPSchema.safeParse(input);
    if (!parse.success) {
      log('warn', 'RSVP validation failed', { errors: parse.error.format() });
      return { success: false, error: 'validation failed', code: 'validation', fieldErrors: parse.error.format() };
    }
    const data: RSVPInput = parse.data;

    // Rate limit by ip+email
    const key = `rsvp:${ip ?? 'unknown'}:${data.email}`;
    const rl = await defaultRateLimiter.check(key, { points: 5, windowSeconds: 60 });
    if (!rl.allowed) {
      log('warn', 'Rate limit exceeded for rsvp', { ip, email: '[redacted]' });
      return { success: false, error: 'rate_limited', code: 'rate_limited' };
    }

    try {
      const supabase = getSupabaseServer();
      const rpcRes = await supabase.rpc('create_event_registration', {
        p_event_id: data.eventId,
        p_name: data.name,
        p_email: data.email,
        p_phone: data.phone ?? null,
        p_seats: data.seats ?? 1
      });
      const { data: rpcData, error: rpcErr } = rpcRes as { data: unknown; error: { message?: string } | null };

      if (rpcErr) {
        const msg = rpcErr.message ?? '';
        log('warn', 'RSVP RPC error', { message: msg });
        if (/event_not_found/i.test(msg)) return { success: false, error: 'event_not_found', code: 'not_found' };
        if (/event_deleted/i.test(msg)) return { success: false, error: 'event_deleted', code: 'not_available' };
        if (/event_not_published/i.test(msg)) return { success: false, error: 'event_not_published', code: 'not_available' };
        if (/event_full/i.test(msg)) return { success: false, error: 'event_full', code: 'full' };
        if (/duplicate_rsvp/i.test(msg)) return { success: false, error: 'duplicate_rsvp', code: 'duplicate' };
        if (/not_enough_seats/i.test(msg)) return { success: false, error: 'not_enough_seats', code: 'full' };
        log('error', 'Unhandled RPC error in create_event_registration', {});
        return { success: false, error: 'db_error', code: 'db_error' };
      }

      const id = rpcData as unknown;
      const returnedId = typeof id === 'object' && id !== null && 'id' in (id as Record<string, unknown>) ? (id as Record<string, unknown>).id as string : (id as unknown as string);
      log('info', 'RSVP created via RPC', { eventId: data.eventId, id: returnedId });
      return { success: true, data: { id: returnedId } };
    } catch {
      log('error', 'Unexpected error in RSVPService.create', {});
      return { success: false, error: 'unexpected', code: 'unexpected' };
    }
  }
}

export default RSVPService;
