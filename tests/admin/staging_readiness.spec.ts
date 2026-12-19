import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(__dirname, '../..');
const read = (p: string) => readFileSync(path.join(root, p), 'utf8');
const STAGING = 'pwggudotwyjykqsrsslh';

async function loadChecker() {
  return (await import(/* @vite-ignore */ pathToFileURL(path.join(root, 'scripts/checkStagingEnv.mjs')).href)) as {
    evaluateStagingEnv: (staging: string, production: string, ref?: string) => string[];
    refFromUrl: (v: string) => string | null;
  };
}

// Synthetic, obviously fake keys: JWT-shaped so role/ref claims can be exercised.
const jwt = (claims: object) =>
  `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
const stagingUrl = `https://${STAGING}.supabase.co`;
const prodText = [
  'SUPABASE_URL=https://prodprodprodprodprod.supabase.co',
  'NEXT_PUBLIC_SUPABASE_URL=https://prodprodprodprodprod.supabase.co',
  `NEXT_PUBLIC_SUPABASE_ANON_KEY=${jwt({ role: 'anon', ref: 'prodprodprodprodprod' })}`,
  `SUPABASE_SERVICE_ROLE_KEY=${jwt({ role: 'service_role', ref: 'prodprodprodprodprod' })}`,
].join('\n');
const goodStaging = [
  `SUPABASE_URL=${stagingUrl}`,
  `NEXT_PUBLIC_SUPABASE_URL=${stagingUrl}`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY=${jwt({ role: 'anon', ref: STAGING })}`,
  `SUPABASE_SERVICE_ROLE_KEY=${jwt({ role: 'service_role', ref: STAGING })}`,
].join('\n');

describe('staging environment safety check', () => {
  it('accepts a complete staging file that shares nothing with production', async () => {
    const { evaluateStagingEnv } = await loadChecker();
    expect(evaluateStagingEnv(goodStaging, prodText)).toEqual([]);
  });

  it('reports missing keys', async () => {
    const { evaluateStagingEnv } = await loadChecker();
    const r = evaluateStagingEnv(`SUPABASE_URL=${stagingUrl}\nNEXT_PUBLIC_SUPABASE_URL=${stagingUrl}`, prodText);
    expect(r.join(' ')).toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY is missing');
    expect(r.join(' ')).toContain('SUPABASE_SERVICE_ROLE_KEY is missing');
  });

  it('rejects a production URL or production keys copied into staging', async () => {
    const { evaluateStagingEnv } = await loadChecker();
    expect(evaluateStagingEnv(prodText, prodText).join(' ')).toMatch(/does not point at the staging project/);
    expect(evaluateStagingEnv(prodText, prodText).join(' ')).toMatch(/identical to the production value/);
    const wrongRef = goodStaging.replace(/SUPABASE_SERVICE_ROLE_KEY=.*/, `SUPABASE_SERVICE_ROLE_KEY=${jwt({ role: 'service_role', ref: 'someotherproject' })}`);
    expect(evaluateStagingEnv(wrongRef, prodText).join(' ')).toMatch(/different Supabase project/);
  });

  it('rejects swapped anon and service-role keys', async () => {
    const { evaluateStagingEnv } = await loadChecker();
    const swapped = [
      `SUPABASE_URL=${stagingUrl}`,
      `NEXT_PUBLIC_SUPABASE_URL=${stagingUrl}`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY=${jwt({ role: 'service_role', ref: STAGING })}`,
      `SUPABASE_SERVICE_ROLE_KEY=${jwt({ role: 'anon', ref: STAGING })}`,
    ].join('\n');
    const r = evaluateStagingEnv(swapped, prodText).join(' ');
    expect(r).toContain('anon key slot contains a service_role key');
    expect(r).toContain('service-role key slot contains an anon key');
  });

  it('never echoes values in its messages', async () => {
    const { evaluateStagingEnv } = await loadChecker();
    const secret = jwt({ role: 'service_role', ref: 'zzzzzzzzzzzzzzzzzzzz' });
    const out = evaluateStagingEnv(goodStaging.replace(/SUPABASE_SERVICE_ROLE_KEY=.*/, `SUPABASE_SERVICE_ROLE_KEY=${secret}`), prodText).join(' ');
    expect(out).not.toContain(secret);
  });
});

describe('staging environment file', () => {
  it('exists and is git-ignored (contents are never read; values are covered by synthetic fixtures above)', () => {
    expect(existsSync(path.join(root, '.env.staging.local'))).toBe(true);
    expect(read('.gitignore')).toMatch(/^\.env\.\*$/m);
  });

  it('synthetic fixtures with filled keys pass and cover URL, ref and role checks', async () => {
    const { evaluateStagingEnv, REQUIRED } = (await loadChecker()) as Awaited<ReturnType<typeof loadChecker>> & { REQUIRED: string[] };
    expect(REQUIRED).toEqual(['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']);
    expect(evaluateStagingEnv(goodStaging, prodText)).toEqual([]);
    const wrongUrl = goodStaging.replace(new RegExp(STAGING, 'g'), 'prodprodprodprodprod');
    expect(evaluateStagingEnv(wrongUrl, prodText).join(' ')).toMatch(/does not point at the staging project/);
  });

  it('staging ref is different from the production ref in .env.local (compared without printing)', async () => {
    const { refFromUrl } = await loadChecker();
    const p = path.join(root, '.env.local');
    if (!existsSync(p)) return;
    const line = read('.env.local').split(/\r?\n/).find((l) => /^(NEXT_PUBLIC_)?SUPABASE_URL=/.test(l)) ?? '';
    const prodRef = refFromUrl(line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, ''));
    expect(prodRef).toBeTruthy();
    expect(prodRef).not.toBe(STAGING);
  });
});

describe('migration readiness (static)', () => {
  const dir = path.join(root, 'supabase/proposed-staging');

  it('proposed files are ordered P006-P010 and none is in the applied migrations folder', () => {
    expect(readdirSync(dir).filter((f) => f.endsWith('.sql')).map((f) => f.slice(0, 4))).toEqual(['P006', 'P007', 'P008', 'P009', 'P010']);
    expect(readdirSync(path.join(root, 'supabase/migrations')).length).toBe(6);
  });

  it('baseline grants give anon only SELECT on the four public storefront tables', () => {
    const sql = read('supabase/proposed-staging/P006_baseline_table_grants.sql');
    const anonGrants = [...sql.matchAll(/GRANT ([^;]*?) ON ([^;]*?) TO ([^;]*);/g)].filter((m) => /\banon\b/.test(m[3]) && !/SCHEMA/.test(m[2]));
    expect(anonGrants).toHaveLength(1);
    expect(anonGrants[0][1].trim()).toBe('SELECT');
    for (const t of ['brands', 'products', 'product_images', 'events']) expect(anonGrants[0][2]).toContain(`public.${t}`);
    expect(anonGrants[0][2]).not.toMatch(/profiles|hold_requests|event_registrations|audit_logs|site_settings|members/);
  });

  it('verification scripts are SELECT-only', () => {
    for (const f of ['supabase/verification/verify_migrations.sql', 'supabase/verification/verify_staging_admin.sql']) {
      const sql = read(f).replace(/--.*$/gm, '').replace(/'[^']*'/g, "''");
      expect(sql, f).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|GRANT|REVOKE|TRUNCATE)\b/i);
    }
  });

  it('documents the staging checklist and credential sources without values', () => {
    const doc = read('docs/staging-readiness.md');
    for (const s of ['Project URL', 'anon', 'service_role', 'Do not paste', 'P006', 'verify_staging_admin.sql']) expect(doc).toContain(s);
    expect(doc).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
  });
});
