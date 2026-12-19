// Staging launcher (NOT run automatically). Usage: node scripts/startStaging.mjs
// Validates .env.staging.local offline, injects it into the child process only, and starts a
// separate Next dev server on port 3001 with its own build directory. Prints no values.
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { evaluateStagingEnv, parseEnv } from './checkStagingEnv.mjs';

const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const stagingText = read('.env.staging.local');
const problems = evaluateStagingEnv(stagingText, read('.env.local'));
if (problems.length) {
  console.log('REFUSING TO START:');
  for (const m of problems) console.log(` - ${m}`);
  process.exit(1);
}
if (!/NEXT_DIST_DIR/.test(read('next.config.js'))) {
  console.log('REFUSING TO START: next.config.js does not yet support NEXT_DIST_DIR (a separate .next-staging directory).');
  console.log('Add distDir: process.env.NEXT_DIST_DIR || ".next" first, so the live dev server\'s .next is never shared.');
  process.exit(1);
}

// Process variables take precedence over .env.local in Next, so production values are never used.
const env = { ...process.env, ...parseEnv(stagingText), NEXT_DIST_DIR: '.next-staging', PORT: '3001' };
console.log('Starting STAGING admin on http://localhost:3001 (admin writes stay disabled in code).');
const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', 'dev', '-p', '3001'], { env, stdio: 'inherit', shell: process.platform === 'win32' });
child.on('exit', (code) => process.exit(code ?? 0));
