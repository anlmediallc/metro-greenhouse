import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  join(process.cwd(), 'supabase', 'migrations', '0004_hold_rsvp_rpc.sql'),
  'utf8',
);
const code = sql.replace(/--.*$/gm, '');

describe('0004_hold_rsvp_rpc.sql syntax', () => {
  it('does not nest $$-quoted function bodies inside a $$-quoted DO block', () => {
    expect(code).not.toMatch(/\bDO\s+\$\$/i);
  });

  it('has balanced $$ delimiters (two per function)', () => {
    const count = (code.match(/\$\$/g) ?? []).length;
    expect(count).toBe(4);
  });

  it('defines both SECURITY DEFINER functions with an empty search_path', () => {
    for (const fn of ['create_hold_request', 'create_event_registration']) {
      const start = code.indexOf(`CREATE OR REPLACE FUNCTION public.${fn}(`);
      expect(start).toBeGreaterThan(-1);
      const end = code.indexOf("SET search_path = '';", start);
      expect(end).toBeGreaterThan(start);
      expect(code.slice(start, end)).toMatch(/\$\$ LANGUAGE plpgsql SECURITY DEFINER/);
    }
  });

  it('keeps EXECUTE restricted to service_role', () => {
    expect(code).toMatch(/REVOKE ALL ON FUNCTION public\.create_hold_request[\s\S]*?FROM PUBLIC, anon, authenticated;/);
    expect(code).toMatch(/GRANT EXECUTE ON FUNCTION public\.create_hold_request[\s\S]*?TO service_role;/);
    expect(code).toMatch(/REVOKE ALL ON FUNCTION public\.create_event_registration[\s\S]*?FROM PUBLIC, anon, authenticated;/);
    expect(code).toMatch(/GRANT EXECUTE ON FUNCTION public\.create_event_registration[\s\S]*?TO service_role;/);
  });
});
