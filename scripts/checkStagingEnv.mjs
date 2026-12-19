// Offline safety check for .env.staging.local. Prints only pass/fail messages, never values.
// Usage: node scripts/checkStagingEnv.mjs
import { existsSync, readFileSync } from 'node:fs';

export const STAGING_REF = 'pwggudotwyjykqsrsslh';
export const REQUIRED = [
  'SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
];

export function parseEnv(text) {
  const out = {};
  for (const raw of (text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

export function refFromUrl(value) {
  try {
    const host = new URL(value).hostname;
    return host.endsWith('.supabase.co') ? host.split('.')[0] : null;
  } catch {
    return null;
  }
}

function decodeJwt(key) {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

// Returns problem descriptions; an empty list means the file is safe to use.
export function evaluateStagingEnv(stagingText, productionText, expectedRef = STAGING_REF) {
  const problems = [];
  const s = parseEnv(stagingText);
  const p = parseEnv(productionText);

  for (const k of REQUIRED) if (!s[k]) problems.push(`${k} is missing or empty`);

  for (const k of ['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']) {
    if (s[k] && refFromUrl(s[k]) !== expectedRef) problems.push(`${k} does not point at the staging project`);
  }

  const prodRefs = ['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'].map((k) => refFromUrl(p[k] || '')).filter(Boolean);
  if (prodRefs.includes(expectedRef)) problems.push('the staging ref equals the production ref');

  for (const k of ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) {
    if (!s[k]) continue;
    if (p[k] && p[k] === s[k]) problems.push(`${k} is identical to the production value`);
    const claims = decodeJwt(s[k]);
    if (claims?.ref && claims.ref !== expectedRef) problems.push(`${k} belongs to a different Supabase project`);
  }

  if (decodeJwt(s.NEXT_PUBLIC_SUPABASE_ANON_KEY || '')?.role === 'service_role') {
    problems.push('the anon key slot contains a service_role key');
  }
  if (decodeJwt(s.SUPABASE_SERVICE_ROLE_KEY || '')?.role === 'anon') {
    problems.push('the service-role key slot contains an anon key');
  }
  return problems;
}

if (process.argv[1]?.endsWith('checkStagingEnv.mjs')) {
  const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
  if (!existsSync('.env.staging.local')) {
    console.log('FAIL: .env.staging.local not found');
    process.exit(1);
  }
  const problems = evaluateStagingEnv(read('.env.staging.local'), read('.env.local'));
  if (problems.length) {
    console.log('FAIL:');
    for (const m of problems) console.log(` - ${m}`);
    process.exit(1);
  }
  console.log('PASS: staging env is complete, targets the staging project, and shares no key with production.');
}
