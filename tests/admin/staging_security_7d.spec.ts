import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = join(process.cwd(), 'supabase', 'proposed-staging');
const sql: Record<string, string> = {};
for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql'))) {
  sql[f.slice(0, 4)] = readFileSync(join(dir, f), 'utf8');
}

describe('Phase 7D staging SQL security (static review only)', () => {
  it('audit redaction never allowlists customer personal data', () => {
    const p010 = sql.P010;
    expect(p010).toMatch(/audit_redact/);
    const redact = p010.slice(p010.indexOf('audit_redact'), p010.indexOf('write_audit_log'));
    for (const col of ['email', 'phone', 'notes', 'preferred_pickup_window', "'name'"]) {
      expect(redact.includes(col), col).toBe(false);
    }
    expect(p010).toMatch(/audit_redact\(/);
  });

  it('audit log is not writable by API roles', () => {
    expect(sql.P010).toMatch(/REVOKE ALL ON (TABLE )?public\.audit_logs FROM anon, authenticated/i);
    expect(sql.P010).not.toMatch(/GRANT (INSERT|UPDATE|DELETE)[^;]*audit_logs/i);
  });

  it('hold and RSVP updates are status-only, with no table-wide UPDATE', () => {
    expect(sql.P008).toMatch(/GRANT UPDATE \(status\) ON public\.hold_requests/i);
    expect(sql.P008).toMatch(/GRANT UPDATE \(status\) ON public\.event_registrations/i);
    expect(sql.P008).not.toMatch(/GRANT [^;(]*UPDATE[^;(]* ON (TABLE )?public\.(hold_requests|event_registrations)/i);
  });

  it('computed and counter columns are not writable', () => {
    const grants = sql.P008.match(/GRANT [^;]*;/gi)?.join('\n') ?? '';
    expect(grants).not.toMatch(/seats_reserved|is_full|search_vector/);
  });

  it('role changes by end users are blocked and profiles have no write path', () => {
    expect(sql.P007).toMatch(/guard_profile_role/);
    expect(sql.P007).toMatch(/42501/);
    expect(sql.P007).not.toMatch(/CREATE POLICY[^;]*ON public\.profiles[^;]*FOR (INSERT|UPDATE|ALL)/i);
    expect(sql.P008).not.toMatch(/GRANT [^;]*ON (TABLE )?public\.profiles/i);
  });

  it('storage has no public listing and constrains paths', () => {
    expect(sql.P009).toMatch(/DROP POLICY IF EXISTS product_images_storage_public_read/i);
    expect(sql.P009).not.toMatch(/CREATE POLICY product_images_storage_public_read/i);
    expect(sql.P009).toMatch(/jpe\?g\|png\|webp/);
    expect(sql.P009).toMatch(/\.\./);
  });

  it('policies and triggers are idempotent', () => {
    for (const [f, text] of Object.entries(sql)) {
      for (const m of text.matchAll(/CREATE POLICY (\w+)/g)) {
        expect(text, `${f} ${m[1]}`).toMatch(new RegExp(`DROP POLICY IF EXISTS ${m[1]}\\b`));
      }
      for (const m of text.matchAll(/CREATE TRIGGER (\w+)/g)) {
        expect(text, `${f} ${m[1]}`).toMatch(new RegExp(`DROP TRIGGER IF EXISTS ${m[1]}\\b`));
      }
      expect(text, f).not.toMatch(/CREATE FUNCTION/i);
    }
  });

  it('verification script remains SELECT-only', () => {
    const v = readFileSync(join(process.cwd(), 'supabase', 'verification', 'verify_staging_admin.sql'), 'utf8')
      .replace(/--.*$/gm, '')
      .replace(/'[^']*'/g, "''");
    expect(v).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|GRANT|REVOKE|TRUNCATE)\b/i);
  });
});
