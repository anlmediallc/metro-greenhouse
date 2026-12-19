import { describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  ADMIN_PERMISSIONS,
  ADMIN_WRITES_ENABLED,
  runAdminAction,
  type AdminActor,
} from '../../lib/admin/actions';
import { brandFormSchema } from '../../lib/admin/schemas';

const root = path.resolve(__dirname, '../..');
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');
const statusErr = (status: number) => Object.assign(new Error('x'), { status });
const valid = { name: 'Brand', slug: 'brand' };

function run(opts: { actor?: AdminActor; authError?: Error; input?: unknown; enabled?: boolean; permission?: keyof typeof ADMIN_PERMISSIONS }) {
  const write = vi.fn(async () => 'saved');
  const authorize = vi.fn(async () => {
    if (opts.authError) throw opts.authError;
    return opts.actor ?? { id: 'u', role: 'admin' };
  });
  const result = runAdminAction({
    permission: opts.permission ?? 'brand.write',
    schema: brandFormSchema,
    input: opts.input ?? valid,
    authorize,
    write,
    writesEnabled: opts.enabled,
  });
  return { result, write, authorize };
}

describe('admin action pipeline', () => {
  it('writes are disabled by default', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });

  it('rejects unauthenticated callers before validating or writing', async () => {
    const { result, write } = run({ authError: statusErr(401), input: {}, enabled: true });
    expect(await result).toMatchObject({ success: false, code: 'unauthenticated' });
    expect(write).not.toHaveBeenCalled();
  });

  it('rejects forbidden callers and unexpected auth failures', async () => {
    expect(await run({ authError: statusErr(403), enabled: true }).result).toMatchObject({ code: 'forbidden' });
    expect(await run({ authError: new Error('boom'), enabled: true }).result).toMatchObject({ code: 'failed' });
  });

  it('enforces per-permission roles: managers cannot write catalog content', async () => {
    const { result, write } = run({ actor: { id: 'm', role: 'manager' }, enabled: true });
    expect(await result).toMatchObject({ success: false, code: 'forbidden' });
    expect(write).not.toHaveBeenCalled();
    const status = run({ actor: { id: 'm', role: 'manager' }, enabled: true, permission: 'hold.updateStatus' });
    expect((await status.result).success).toBe(true);
  });

  it('refuses customer and unknown roles', async () => {
    for (const role of ['customer', '', 'superuser']) {
      expect(await run({ actor: { id: 'c', role }, enabled: true }).result).toMatchObject({ code: 'forbidden' });
    }
  });

  it('validates input on the server and returns field errors', async () => {
    const { result, write } = run({ input: { name: '', slug: 'Bad Slug' }, enabled: true });
    const r = await result;
    expect(r).toMatchObject({ success: false, code: 'invalid_input' });
    expect(r.success === false && r.fieldErrors?.name).toBeTruthy();
    expect(write).not.toHaveBeenCalled();
  });

  it('never calls the writer and never reports success while writes are disabled', async () => {
    const { result, write } = run({});
    const r = await result;
    expect(r).toMatchObject({ success: false, code: 'writes_disabled' });
    expect(write).not.toHaveBeenCalled();
  });

  it('calls the writer only when explicitly enabled, with parsed data', async () => {
    const { result, write } = run({ enabled: true });
    expect(await result).toEqual({ success: true, data: 'saved' });
    expect(write).toHaveBeenCalledWith({ id: 'u', role: 'admin' }, expect.objectContaining({ slug: 'brand' }));
  });

  it('hides writer errors from the caller', async () => {
    const r = await runAdminAction({
      permission: 'brand.write', schema: brandFormSchema, input: valid, writesEnabled: true,
      authorize: async () => ({ id: 'u', role: 'owner' }),
      write: async () => { throw new Error('secret db detail'); },
    });
    expect(r).toMatchObject({ code: 'failed' });
    expect(JSON.stringify(r)).not.toContain('secret');
  });

  it('server action entry points authorize on the server and wire no writer', () => {
    const src = read('lib/admin/serverActions.ts');
    expect(src).toContain("import 'server-only'");
    expect(src).toContain('requireAdmin(cookies())');
    expect(src).not.toMatch(/SERVICE_ROLE|createClient|supabaseClient|\.insert\(|\.update\(|\.delete\(|\.rpc\(/);
  });
});

describe('proposed staging SQL (static review only, never executed)', () => {
  const dir = path.join(root, 'supabase/proposed-staging');
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql'));
  const sql = Object.fromEntries(files.map((f) => [f, readFileSync(path.join(dir, f), 'utf8')]));

  it('lives outside supabase/migrations and is marked as not applied', () => {
    expect(files.length).toBe(5);
    for (const f of files) {
      expect(sql[f]).toMatch(/PROPOSED \(NOT APPLIED\)/);
      expect(sql[f]).toMatch(/Staging|staging/);
    }
    const migrations = readdirSync(path.join(root, 'supabase/migrations'));
    expect(migrations.some((m) => /^P0/.test(m) || /^0(0[7-9]|1\d)/.test(m))).toBe(false);
  });

  it('has no destructive statements', () => {
    for (const f of files) {
      expect(sql[f], f).not.toMatch(/\b(DROP TABLE|TRUNCATE|DROP SCHEMA|DELETE FROM|ALTER TABLE[^;]*DISABLE ROW LEVEL SECURITY)\b/i);
    }
  });

  it('creates no DELETE policy on application tables and no write policy on profiles or audit_logs', () => {
    const all = Object.values(sql).join('\n');
    expect(all).not.toMatch(/CREATE POLICY \w+ ON public\.(profiles|audit_logs) FOR (INSERT|UPDATE|DELETE)/);
    expect(all).not.toMatch(/CREATE POLICY \w+ ON public\.\w+ FOR DELETE/);
  });

  it('never grants anything to anon or PUBLIC on staff data, and never uses USING (true)', () => {
    const all = Object.entries(sql).filter(([f]) => !f.startsWith('P006')).map(([, v]) => v).join('\n');
    expect(all).not.toMatch(/GRANT [^;]*TO[^;]*\banon\b/i);
    expect(all).not.toMatch(/USING \(true\)|WITH CHECK \(true\)/i);
  });

  it('every SECURITY DEFINER function pins an empty search_path and revokes public execute', () => {
    for (const f of files) {
      const defs = sql[f].match(/SECURITY DEFINER/g)?.length ?? 0;
      const paths = sql[f].match(/SET search_path = ''/g)?.length ?? 0;
      expect(paths, f).toBeGreaterThanOrEqual(defs);
      if (defs) expect(sql[f], f).toMatch(/REVOKE ALL ON FUNCTION/);
    }
  });

  it('write policies all use the admin check, and request updates the staff check', () => {
    const w = sql['P008_admin_write_policies.sql'];
    for (const m of w.matchAll(/CREATE POLICY (\w+) ON public\.(\w+) FOR (INSERT|UPDATE)[^;]*;/g)) {
      const expected = /^(hold_requests|event_registrations)$/.test(m[2]) ? 'is_staff()' : 'is_admin()';
      expect(m[0], m[1]).toContain(expected);
    }
  });

  it('storage bucket limits size and mime types and restricts writes to admins', () => {
    const s = sql['P009_product_images_storage.sql'];
    expect(s).toContain('file_size_limit');
    expect(s).toContain('allowed_mime_types');
    expect(s).not.toMatch(/image\/svg/);
    for (const op of ['INSERT', 'UPDATE', 'DELETE']) {
      expect(s).toMatch(new RegExp(`FOR ${op} TO authenticated[^;]*is_admin\\(\\)`));
    }
  });

  it('audit log is readable only by admins and has no insert path for users', () => {
    const a = sql['P010_audit_logging.sql'];
    expect(a).toMatch(/audit_logs_admin_select[^;]*is_admin\(\)/);
    expect(a).toMatch(/REVOKE ALL ON FUNCTION public\.write_audit_log\(\) FROM PUBLIC, anon, authenticated/);
    expect(a).not.toMatch(/GRANT INSERT/);
  });

  it('documentation exists and says nothing was run', () => {
    expect(read('docs/staging-setup.md')).toMatch(/Nothing here has been run/);
    expect(read('docs/admin-security-review.md')).toMatch(/No database, SQL or credentials were used/);
  });
});
