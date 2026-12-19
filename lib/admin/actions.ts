import type { ZodTypeAny, z } from 'zod';
import { collectErrors, type FieldErrors } from './schemas';

export type StaffRole = 'owner' | 'admin' | 'manager';

// Mirrors the proposed RLS policies in supabase/proposed-staging (P008).
export const ADMIN_PERMISSIONS = {
  'brand.write': ['owner', 'admin'],
  'product.write': ['owner', 'admin'],
  'product.image.write': ['owner', 'admin'],
  'event.write': ['owner', 'admin'],
  'site.write': ['owner', 'admin'],
  'hold.updateStatus': ['owner', 'admin', 'manager'],
  'rsvp.updateStatus': ['owner', 'admin', 'manager'],
} as const satisfies Record<string, readonly StaffRole[]>;

export type AdminPermission = keyof typeof ADMIN_PERMISSIONS;

// Hard-coded off. It is deliberately not read from an environment variable, so enabling writes
// requires a reviewed code change after an isolated staging project is approved.
export const ADMIN_WRITES_ENABLED = false as boolean;

export type AdminActionResult<T = never> =
  | { success: true; data: T }
  | {
      success: false;
      code: 'unauthenticated' | 'forbidden' | 'invalid_input' | 'writes_disabled' | 'csrf_failed' | 'not_staging' | 'duplicate_slug' | 'failed';
      message: string;
      fieldErrors?: FieldErrors;
    };

export interface AdminActor {
  id: string;
  role: string;
}

export interface AdminActionDeps<S extends ZodTypeAny, T> {
  permission: AdminPermission;
  schema: S;
  input: unknown;
  authorize: () => Promise<AdminActor>;
  // The only code that may mutate data. Never called while writes are disabled.
  write: (actor: AdminActor, data: z.infer<S>) => Promise<T>;
  writesEnabled?: boolean;
  // Returns false when the request did not come from an approved origin (CSRF defence). Checked first.
  verifyOrigin?: () => boolean;
  // Returns a problem description when the runtime is not the approved staging project. Checked after the write switch.
  assertEnvironment?: () => string | null;
}

// Postgres unique_violation. The writer lets it escape so the pipeline can answer with a field error.
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === '23505';
}

/**
 * Order is fixed: verify origin, authorize on the server, validate input, check the write switch,
 * check the environment, then write.
 * Callers must never rely on client-side role checks.
 */
export async function runAdminAction<S extends ZodTypeAny, T>(
  deps: AdminActionDeps<S, T>,
): Promise<AdminActionResult<T>> {
  if (deps.verifyOrigin && !deps.verifyOrigin()) {
    return { success: false, code: 'csrf_failed', message: 'The request could not be verified. Reload the page and try again.' };
  }

  let actor: AdminActor;
  try {
    actor = await deps.authorize();
  } catch (error) {
    const status = error instanceof Error && 'status' in error ? (error as { status?: number }).status : undefined;
    if (status === 401) return { success: false, code: 'unauthenticated', message: 'Sign in required.' };
    if (status === 403) return { success: false, code: 'forbidden', message: 'You do not have permission.' };
    return { success: false, code: 'failed', message: 'Unable to verify permissions.' };
  }

  const allowed = ADMIN_PERMISSIONS[deps.permission] as readonly string[];
  if (!allowed.includes(actor.role)) {
    return { success: false, code: 'forbidden', message: 'You do not have permission.' };
  }

  const parsed = deps.schema.safeParse(deps.input);
  if (!parsed.success) {
    return { success: false, code: 'invalid_input', message: 'Please fix the highlighted fields.', fieldErrors: collectErrors(parsed.error) };
  }

  if (!(deps.writesEnabled ?? ADMIN_WRITES_ENABLED)) {
    return {
      success: false,
      code: 'writes_disabled',
      message: 'Admin writes are disabled until an isolated staging Supabase project is approved. Nothing was saved.',
    };
  }

  if (deps.assertEnvironment && deps.assertEnvironment() !== null) {
    return { success: false, code: 'not_staging', message: 'Writes are only permitted against the approved staging project.' };
  }

  try {
    return { success: true, data: await deps.write(actor, parsed.data) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { success: false, code: 'duplicate_slug', message: 'That slug is already in use.', fieldErrors: { slug: 'That slug is already in use.' } };
    }
    return { success: false, code: 'failed', message: 'The change could not be saved.' };
  }
}
