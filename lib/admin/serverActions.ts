import 'server-only';
import { cookies } from 'next/headers';
import { requireAdmin } from '../auth/server';
import { runAdminAction, type AdminActionResult } from './actions';
import { brandFormSchema, eventFormSchema, productFormSchema } from './schemas';

// Server-side entry points for future admin forms. They authorize and validate on the server and
// have no writer wired in, so even with writes switched on they cannot mutate anything yet.
const noWriter = async (): Promise<never> => {
  throw new Error('No admin writer is configured.');
};
const authorize = () => requireAdmin(cookies());

export async function saveProductAction(input: unknown): Promise<AdminActionResult<never>> {
  return runAdminAction({ permission: 'product.write', schema: productFormSchema, input, authorize, write: noWriter });
}
export async function saveBrandAction(input: unknown): Promise<AdminActionResult<never>> {
  return runAdminAction({ permission: 'brand.write', schema: brandFormSchema, input, authorize, write: noWriter });
}
export async function saveEventAction(input: unknown): Promise<AdminActionResult<never>> {
  return runAdminAction({ permission: 'event.write', schema: eventFormSchema, input, authorize, write: noWriter });
}
