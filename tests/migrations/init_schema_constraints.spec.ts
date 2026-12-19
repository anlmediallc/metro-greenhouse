import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  join(process.cwd(), 'supabase', 'migrations', '0001_init_schema.sql'),
  'utf8',
);

describe('0001_init_schema.sql constraints', () => {
  it('declares each named constraint only once', () => {
    const names = [...sql.matchAll(/ADD\s+CONSTRAINT\s+(\w+)|\bCONSTRAINT\s+(\w+)/gi)].map(
      (m) => (m[1] ?? m[2]).toLowerCase(),
    );
    expect(names.length).toBeGreaterThan(0);
    expect(new Set(names).size).toBe(names.length);
  });

  it('guards every ALTER TABLE ADD CONSTRAINT against duplicate_object on re-run', () => {
    const adds = [...sql.matchAll(/ALTER\s+TABLE\s+\w+\s+ADD\s+CONSTRAINT\s+(\w+)/gi)];
    expect(adds.length).toBeGreaterThan(0);
    for (const match of adds) {
      const start = sql.lastIndexOf('DO $$', match.index);
      const end = sql.indexOf('END$$;', match.index);
      expect(start, `${match[1]} must be inside a DO block`).toBeGreaterThan(-1);
      const block = sql.slice(start, end);
      expect(block).toMatch(/EXCEPTION\s+WHEN\s+duplicate_object\s+THEN\s+NULL/i);
      expect(block.match(/ADD\s+CONSTRAINT/gi)).toHaveLength(1);
    }
  });
});
