#!/usr/bin/env node
// CI: fail if an agent branch touches human-owned paths. Usage: node scripts/path-guard.mjs <branch> <base-ref>
import { execFileSync } from 'node:child_process';
export const FORBIDDEN = [/^\.github\//, /^\.claude\//, /^AGENTS\.md$/, /^specs\//, /^team\.config\.json$/, /^practice\/profile\.md$/];
export const violations = files => files.filter(f => FORBIDDEN.some(r => r.test(f)));
if (import.meta.url === `file://${process.argv[1]}`) {
  const [branch = '', base = 'origin/main'] = process.argv.slice(2);
  if (!branch.startsWith('agent/')) { console.log(`path-guard: ${branch || '(none)'} is not an agent branch, skipping`); process.exit(0); }
  const files = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const bad = violations(files);
  if (bad.length) { console.error('path-guard: agent branch touches human-owned paths:\n  ' + bad.join('\n  ')); process.exit(1); }
  console.log(`path-guard: ok (${files.length} files)`);
}
