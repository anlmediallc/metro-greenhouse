import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

describe('Phase 8F staging verification hardening', () => {
  const verification = read('supabase/verification/verify_staging_admin.sql');

  it('compares effective API-role table and every column privilege to explicit allowlists', () => {
    expect(verification).toContain('only expected table-level grants');
    expect(verification).toContain('only expected column-level grants');
    expect(verification).toContain('has_table_privilege');
    expect(verification).toContain('has_column_privilege');

    const migration = read('supabase/proposed-staging/P008_admin_write_policies.sql');
    const grants = migration.matchAll(/GRANT (INSERT|UPDATE) \(([^)]*)\) ON public\.(\w+) TO authenticated;/gi);
    let grantCount = 0;
    for (const grant of grants) {
      grantCount += 1;
      const columns = grant[2].split(',').map((column) => `'${column.trim()}'`).join(',');
      expect(verification).toContain(
        `('authenticated','${grant[3]}','${grant[1].toUpperCase()}',ARRAY[${columns}])`,
      );
    }
    expect(grantCount).toBeGreaterThan(0);
  });

  it('checks expected policy placement, exact storage MIME types, and all audit trigger definitions', () => {
    for (const policy of [
      'brands_public_select_non_deleted',
      'profiles_select_own',
      'brands_admin_insert',
      'hold_requests_staff_update',
      'audit_logs_admin_select',
      'product_images_storage_admin_delete',
    ]) {
      expect(verification).toContain(`'${policy}'`);
    }
    expect(verification).toContain(
      "allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']::text[]",
    );
    expect(verification).toContain("tr.tgtype <> 29");
    expect(verification).toContain("tr.tgfoid <> 'public.write_audit_log()'::regprocedure");
  });

  it('remains read-only and documents reported versus independently verified migration state', () => {
    const sql = verification
      .replace(/--.*$/gm, '')
      .replace(/'[^']*'/g, "''");
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|GRANT|REVOKE|TRUNCATE)\b/i);

    const stagingReadiness = read('docs/staging-readiness.md');
    const adminReadiness = read('docs/admin-write-readiness.md');
    for (const doc of [stagingReadiness, adminReadiness]) {
      expect(doc).toMatch(/reported applied/i);
      expect(doc).toMatch(/not independently verified/i);
      expect(doc).toMatch(/current staging state is unknown/i);
    }
  });
});
