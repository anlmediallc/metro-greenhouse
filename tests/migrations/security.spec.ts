import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDirectory = join(process.cwd(), 'supabase', 'migrations');
const migrationFiles = readdirSync(migrationsDirectory)
  .filter((file) => file.endsWith('.sql'))
  .sort();
const migrations = new Map(
  migrationFiles.map((file) => [file, readFileSync(join(migrationsDirectory, file), 'utf8')]),
);

describe('Supabase migration security and compatibility', () => {
  it('uses PostgreSQL-compatible guarded enum creation', () => {
    const migrationText = [...migrations.values()].join('\n');

    expect(migrationText).not.toMatch(/CREATE\s+TYPE\s+IF\s+NOT\s+EXISTS/i);
    expect(migrations.get('0001_init_schema.sql')).toMatch(
      /DO\s+\$\$\s+BEGIN[\s\S]*CREATE TYPE product_status_enum[\s\S]*EXCEPTION WHEN duplicate_object/i,
    );
    expect(migrations.get('0003_product_status_enum.sql')).toMatch(
      /DO\s+\$\$\s+BEGIN[\s\S]*CREATE TYPE product_status_enum[\s\S]*EXCEPTION WHEN duplicate_object/i,
    );
  });

  it('creates only the authenticated own-profile SELECT policy', () => {
    const sql = migrations.get('0006_profiles_select_own.sql') ?? '';

    expect(sql).toMatch(/ALTER TABLE public\.profiles ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/FOR SELECT\s+TO authenticated\s+USING\s*\(\(SELECT auth\.uid\(\)\) = id\)/i);
    expect(sql).not.toMatch(/FOR\s+(INSERT|UPDATE|DELETE|ALL)\b/i);
  });

  it('pins SECURITY DEFINER RPC search paths and limits execution to service_role', () => {
    const sql = migrations.get('0004_hold_rsvp_rpc.sql') ?? '';
    const holdFunction = sql.slice(
      sql.indexOf('CREATE OR REPLACE FUNCTION public.create_hold_request'),
      sql.indexOf('CREATE OR REPLACE FUNCTION public.create_event_registration'),
    );
    const rsvpFunction = sql.slice(
      sql.indexOf('CREATE OR REPLACE FUNCTION public.create_event_registration'),
      sql.indexOf('REVOKE ALL ON FUNCTION public.create_hold_request'),
    );

    for (const functionSql of [holdFunction, rsvpFunction]) {
      expect(functionSql).toMatch(/SECURITY DEFINER\s+SET search_path = ''/i);
      expect(functionSql).toMatch(/FROM public\./i);
      expect(functionSql).toMatch(/INTO public\./i);
    }

    expect(sql).toMatch(/REVOKE ALL ON FUNCTION public\.create_hold_request\([^;]+FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.create_hold_request\([^;]+TO service_role/i);
    expect(sql).toMatch(/REVOKE ALL ON FUNCTION public\.create_event_registration\([^;]+FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.create_event_registration\([^;]+TO service_role/i);
  });

  it('uses a correctly quoted product status literal in the dynamic RLS policy', () => {
    expect(migrations.get('0002_rls_minimal.sql')).toMatch(
      /USING\s*\(deleted_at IS NULL AND status = 'published'\)/i,
    );
    expect(migrations.get('0002_rls_minimal.sql')).not.toContain("status = ''published''");
  });

  it('drops the product status policy before altering its dependent column', () => {
    const sql = migrations.get('0003_product_status_enum.sql') ?? '';
    const dropPolicyIndex = sql.indexOf('DROP POLICY products_public_select_published');
    const dropImagePolicyIndex = sql.indexOf('DROP POLICY product_images_public_select_on_published_product');
    const alterColumnIndex = sql.indexOf('ALTER TABLE public.products ALTER COLUMN status TYPE product_status_enum');
    const recreatePolicyIndex = sql.lastIndexOf('CREATE POLICY products_public_select_published');
    const recreateImagePolicyIndex = sql.lastIndexOf('CREATE POLICY product_images_public_select_on_published_product');

    expect(dropPolicyIndex).toBeGreaterThanOrEqual(0);
    expect(dropImagePolicyIndex).toBeGreaterThan(dropPolicyIndex);
    expect(alterColumnIndex).toBeGreaterThan(dropPolicyIndex);
    expect(recreatePolicyIndex).toBeGreaterThan(alterColumnIndex);
    expect(recreateImagePolicyIndex).toBeGreaterThan(alterColumnIndex);
  });

  it('keeps the database verification script SELECT-only', () => {
    const verificationSql = readFileSync(
      join(process.cwd(), 'supabase', 'verification', 'verify_migrations.sql'),
      'utf8',
    );
    const executableSql = verificationSql
      .replace(/--.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'(?:''|[^'])*'/g, "''")
      .replace(/"(?:\"\"|[^"])*"/g, '""');

    expect(executableSql.trimStart()).toMatch(/^WITH\b/i);
    expect(executableSql).not.toMatch(
      /\b(INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|DO|CALL|SET|RESET|COMMENT|COPY)\b/i,
    );
  });
});
