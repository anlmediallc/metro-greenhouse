import HoldRequestSchema, { HoldRequestInput } from '../schemas/hold';
import { getSupabaseServer } from '../supabase/server';
import { log } from '../logger';
import { defaultRateLimiter } from '../rateLimiter';

export type ServiceResult<T> = { success: true; data: T } | { success: false; error: string; code?: string; fieldErrors?: unknown };

export class HoldService {
  static async create(input: unknown, ip?: string): Promise<ServiceResult<{ id: string }>> {
    // Validate
    const parse = HoldRequestSchema.safeParse(input);
    if (!parse.success) {
      log('warn', 'Hold validation failed', { errors: parse.error.format() });
      return { success: false, error: 'validation failed', code: 'validation', fieldErrors: parse.error.format() };
    }
    const data: HoldRequestInput = parse.data;

    // Rate limit by ip+email
    const key = `hold:${ip ?? 'unknown'}:${data.email}`;
    const rl = await defaultRateLimiter.check(key, { points: 5, windowSeconds: 60 });
    if (!rl.allowed) {
      log('warn', 'Rate limit exceeded for hold', { ip, email: '[redacted]' });
      return { success: false, error: 'rate_limited', code: 'rate_limited' };
    }

    try {
      // Call RPC to create hold atomically. RPC will raise exceptions we map to error codes.
      const supabase = getSupabaseServer();
      const rpcRes = await supabase.rpc('create_hold_request', {
        p_product_id: data.productId,
        p_name: data.name,
        p_email: data.email,
        p_phone: data.phone ?? null,
        p_quantity: data.quantity ?? 1,
        p_pickup_window: data.pickupWindow ?? null,
        p_notes: data.notes ?? null
      });
      const { data: rpcData, error: rpcErr } = rpcRes as { data: unknown; error: { message?: string } | null };

      if (rpcErr) {
        // Map known DB exception messages to service errors
        const msg = rpcErr.message ?? '';
        log('warn', 'Hold RPC error', { message: msg });
        if (/product_not_found/i.test(msg)) return { success: false, error: 'product_not_found', code: 'not_found' };
        if (/product_deleted/i.test(msg)) return { success: false, error: 'product_deleted', code: 'not_available' };
        if (/product_not_published/i.test(msg)) return { success: false, error: 'product_not_published', code: 'not_available' };
        if (/product_unavailable/i.test(msg)) return { success: false, error: 'product_unavailable', code: 'not_available' };
        if (/duplicate_hold/i.test(msg)) return { success: false, error: 'duplicate_hold', code: 'duplicate' };
        log('error', 'Unhandled RPC error in create_hold_request', {});
        return { success: false, error: 'db_error', code: 'db_error' };
      }

      const id = rpcData as unknown;
      const returnedId = typeof id === 'object' && id !== null && 'id' in (id as Record<string, unknown>) ? (id as Record<string, unknown>).id as string : (id as unknown as string);
      log('info', 'Hold created via RPC', { productId: data.productId, id: returnedId });
      return { success: true, data: { id: returnedId } };
    } catch {
      log('error', 'Unexpected error in HoldService.create', {});
      return { success: false, error: 'unexpected', code: 'unexpected' };
    }
  }
}

export default HoldService;
