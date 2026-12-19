import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import { runAdminAction, type AdminActionResult, type AdminActor, type AdminPermission } from './actions';
import { brandFormSchema, eventFormSchema, productFormSchema } from './schemas';
import { localInputToUtcIso } from './timezone';
import { stagingEnvironmentProblem } from './writeGuards';
import { isSameOrigin } from '../auth/origin';

// Prepared create/update handlers. NOTHING imports this module yet, and every handler goes through
// runAdminAction, which refuses to call a writer while ADMIN_WRITES_ENABLED is false.
// Writers use the signed-in user's anon-key client, so Postgres RLS (P008) still decides what is allowed.
// No service-role key is used or accepted here.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = z.string().regex(UUID, 'Invalid record id');

export const productWriteSchema = productFormSchema.refine((v) => !v.brand_id || UUID.test(v.brand_id), {
  path: ['brand_id'],
  message: 'Choose a valid brand',
});
export const eventWriteSchema = eventFormSchema
  .refine((v) => !v.start_at || localInputToUtcIso(v.start_at) !== null, { path: ['start_at'], message: 'Enter a valid start date and time' })
  .refine((v) => !v.end_at || localInputToUtcIso(v.end_at) !== null, { path: ['end_at'], message: 'Enter a valid end date and time' });

const updateSchema = <S extends z.ZodTypeAny>(values: S) => z.object({ id, values });

export const brandToRow = (v: z.infer<typeof brandFormSchema>) => ({
  name: v.name,
  slug: v.slug,
  description: v.description ?? null,
});

export const productToRow = (v: z.infer<typeof productWriteSchema>) => ({
  name: v.name,
  slug: v.slug,
  brand_id: v.brand_id ?? null,
  short_description: v.short_description ?? null,
  description: v.description ?? null,
  origin: v.origin ?? null,
  strength: v.strength ?? null,
  size: v.size ?? null,
  price_cents: v.price ? Math.round(Number(v.price) * 100) : null,
  call_for_price: v.call_for_price,
  availability: v.availability,
  status: v.status,
  is_new: v.is_new,
  staff_pick: v.staff_pick,
  limited_release: v.limited_release,
});

// Event wall-clock times are entered in the business timezone and stored as UTC.
export const eventToRow = (v: z.infer<typeof eventWriteSchema>) => ({
  title: v.title,
  slug: v.slug,
  short_description: v.short_description ?? null,
  description: v.description ?? null,
  start_at: v.start_at ? localInputToUtcIso(v.start_at) : null,
  end_at: v.end_at ? localInputToUtcIso(v.end_at) : null,
  location: v.location ?? null,
  capacity: v.capacity ? Number(v.capacity) : null,
  status: v.status,
  age_21_plus: v.age_21_plus,
  featured: v.featured,
});

export interface WriteHandlerDeps {
  headers: { get(name: string): string | null };
  authorize: () => Promise<AdminActor>;
  getClient: () => SupabaseClient;
  env?: NodeJS.ProcessEnv;
  writesEnabled?: boolean;
}

type Table = 'brands' | 'products' | 'events';

export function createAdminWriteHandlers(deps: WriteHandlerDeps) {
  const env = deps.env ?? process.env;
  const common = {
    authorize: deps.authorize,
    verifyOrigin: () => isSameOrigin({ headers: deps.headers }, env),
    assertEnvironment: () => stagingEnvironmentProblem(env),
    writesEnabled: deps.writesEnabled,
  };

  // Audit rows are written by the P010 database trigger inside the same transaction as the change, so a failed
  // audit insert aborts the write (fail closed). The app must not report success unless the statement returns.
  async function insertRow(table: Table, row: Record<string, unknown>) {
    const { data, error } = await deps.getClient().from(table).insert(row).select('id').single();
    if (error) throw error;
    return { id: (data as { id: string }).id };
  }
  async function updateRow(table: Table, recordId: string, row: Record<string, unknown>) {
    const { data, error } = await deps.getClient().from(table).update(row).eq('id', recordId).is('deleted_at', null).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw Object.assign(new Error('not found'), { code: 'NOT_FOUND' });
    return { id: (data as { id: string }).id };
  }

  const create = <S extends z.ZodTypeAny>(permission: AdminPermission, table: Table, schema: S, toRow: (v: z.infer<S>) => Record<string, unknown>) =>
    (input: unknown): Promise<AdminActionResult<{ id: string }>> =>
      runAdminAction({ ...common, permission, schema, input, write: (_actor, data) => insertRow(table, toRow(data)) });

  const update = <S extends z.ZodTypeAny>(permission: AdminPermission, table: Table, schema: S, toRow: (v: z.infer<S>) => Record<string, unknown>) =>
    (input: unknown): Promise<AdminActionResult<{ id: string }>> =>
      runAdminAction({
        ...common,
        permission,
        schema: updateSchema(schema),
        input,
        write: (_actor, data) => {
          const { id: recordId, values } = data as { id: string; values: z.infer<S> };
          return updateRow(table, recordId, toRow(values));
        },
      });

  return {
    createBrand: create('brand.write', 'brands', brandFormSchema, brandToRow),
    updateBrand: update('brand.write', 'brands', brandFormSchema, brandToRow),
    createProduct: create('product.write', 'products', productWriteSchema, productToRow),
    updateProduct: update('product.write', 'products', productWriteSchema, productToRow),
    createEvent: create('event.write', 'events', eventWriteSchema, eventToRow),
    updateEvent: update('event.write', 'events', eventWriteSchema, eventToRow),
  };
}
