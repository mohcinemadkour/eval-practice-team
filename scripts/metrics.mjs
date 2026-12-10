#!/usr/bin/env node
// Team KPIs from the board (specs/00-vision-and-goals.md §4). Read-only.
// Usage: node scripts/metrics.mjs [--json]
// Data: `board.mjs list --json` (open tickets) plus closed tickets per work type (`list --closed --type <t> --json`),
// so it works with both backends. The GitHub backend returns at most the 10 most recent closed tickets per type.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as core from './board-core.mjs';

const BOARD = fileURLToPath(new URL('./board.mjs', import.meta.url));
const CLOSED_TYPES = ['feature', 'bug', 'chore', 'research', 'case-study'];
const DAY = 86400000;

const marker = c => (c.body || '').match(/<!--\s*agent:(\w+)\s*-->/)?.[1] || null;
const isHuman = c => marker(c) === 'human' || (marker(c) === null && (c.human ?? c.author === 'human'));
const moves = t => (t.comments || []).map(c => ({ c, m: (c.body || '').match(/\*\*([\w-]+) → ([\w-]+)\*\*/), by: marker(c) })).filter(x => x.m);
const median = xs => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const ratio = (a, b) => (b ? a / b : null);

export function computeMetrics(tickets) {
  const work = tickets.filter(t => core.kindOf(t) === 'work');
  const released = work.filter(t => core.statusOf(t) === 'released');
  const leads = released.map(t => {
    const r = moves(t).findLast(x => x.m[2] === 'released');
    return ((new Date(r ? r.c.createdAt : t.updatedAt) - new Date(t.createdAt)) / DAY);
  }).filter(Number.isFinite);
  const firstReview = t => moves(t).find(x => x.by === 'sentinel' && x.m[1] === 'in-review' && ['done', 'changes-requested'].includes(x.m[2]));
  const reviewed = work.map(firstReview).filter(Boolean);
  const count = (list) => list.reduce((o, t) => { const s = core.statusOf(t); if (s) o[s] = (o[s] || 0) + 1; return o; }, {});
  return {
    leadTimeMedianDays: median(leads),
    reviewed: reviewed.length,
    firstPassRate: ratio(reviewed.filter(x => x.m[2] === 'done').length, reviewed.length),
    released: released.length,
    autonomyRate: ratio(released.filter(t => !(t.comments || []).some(isHuman)).length, released.length),
    status: count(work),
    pipeline: count(tickets.filter(t => core.kindOf(t) === 'prospect')),
  };
}

const pct = r => (r === null ? 'n/a' : `${Math.round(r * 100)}%`);
const dict = o => Object.entries(o).map(([k, v]) => `  ${k}: ${v}`).join('\n') || '  (none)';
export function formatMetrics(m) {
  return [
    `Lead time (median, created → released): ${m.leadTimeMedianDays === null ? 'n/a' : m.leadTimeMedianDays.toFixed(1) + ' days'}  [target ≤ 3]`,
    `First-pass approval: ${pct(m.firstPassRate)} of ${m.reviewed} reviewed  [target 40–80%]`,
    `Autonomy rate: ${pct(m.autonomyRate)} of ${m.released} released  [target ≥ 60%]`,
    '', 'Work by status:', dict(m.status), '', 'Prospects by pipeline stage:', dict(m.pipeline),
  ].join('\n');
}

const board = (...args) => JSON.parse(execFileSync('node', [BOARD, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 }));

/** `list --json` has no comments on the GitHub backend, so work tickets are completed with `show <n> --json`.
 *  `fetch` is injectable so tests need no network. */
export function loadTickets(fetch = board) {
  const byNumber = new Map();
  for (const t of fetch('list', '--json')) byNumber.set(t.number, t);
  for (const type of CLOSED_TYPES) for (const t of fetch('list', '--closed', '--type', type, '--json')) byNumber.set(t.number, t);
  return [...byNumber.values()].map(t => (core.kindOf(t) === 'work' && !(t.comments || []).length ? { ...t, comments: fetch('show', String(t.number), '--json').comments || [] } : t));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const m = computeMetrics(loadTickets());
  console.log(process.argv.includes('--json') ? JSON.stringify(m, null, 1) : formatMetrics(m));
}
