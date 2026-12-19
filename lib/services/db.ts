import { getSupabaseServer } from '../supabase/server';

export async function getProductById(id: string) {
  const supabase = getSupabaseServer();
  return supabase.from('products').select('id,status,deleted_at,availability').eq('id', id).limit(1).single();
}

export async function findPendingHoldByEmail(productId: string, email: string) {
  const supabase = getSupabaseServer();
  return supabase.from('hold_requests').select('id,status,created_at').eq('product_id', productId).eq('email', email).eq('status', 'pending').limit(1);
}

export async function insertHoldRequest(payload: Record<string, unknown>) {
  const supabase = getSupabaseServer();
  return supabase.from('hold_requests').insert(payload).select('id').single();
}

export async function getEventById(id: string) {
  const supabase = getSupabaseServer();
  return supabase.from('events').select('id,status,deleted_at,is_full,capacity,seats_reserved').eq('id', id).limit(1).single();
}

export async function findRegistrationByEmail(eventId: string, email: string) {
  const supabase = getSupabaseServer();
  return supabase.from('event_registrations').select('id,status').eq('event_id', eventId).eq('email', email).limit(1);
}

export async function insertEventRegistration(payload: Record<string, unknown>) {
  const supabase = getSupabaseServer();
  return supabase.from('event_registrations').insert(payload).select('id').single();
}
