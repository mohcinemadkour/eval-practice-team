#!/usr/bin/env node
// Syntax-check every JS/MJS file outside node_modules (no build step, so this is the lint floor).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const skip = new Set(['node_modules', '.git', '.wrangler', 'coverage', '.board', 'runs', 'toolkit']);
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (skip.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(m?js)$/.test(e.name)) files.push(p); } })('.');
let bad = 0;
for (const f of files) { try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad++; console.error(String(e.stderr)); } }
console.log(`lint: ${files.length} files, ${bad} errors`); process.exit(bad ? 1 : 0);
