// Run: node --test scripts/test/   (no network; fixture board only)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { computeMetrics, formatMetrics, loadTickets } from '../metrics.mjs';

const D = d => `2026-12-${String(d).padStart(2, '0')}T00:00:00Z`;
const audit = (role, from, to, day) => ({ author: 'x', human: false, createdAt: D(day), body: `<!-- agent:${role} --> **${from} → ${to}**: note` });
const T = (number, status, created, comments = [], extra = {}) => ({
  number, title: 't' + number, state: status === 'released' ? 'closed' : 'open', createdAt: D(created), comments,
  labels: ['type:feature', 'track:build', 'priority:P2', 'status:' + status], ...extra,
});

// 10: first-pass approve, no human; 11: one round of changes, no human; 12: first-pass approve but a human commented
const board = [
  T(10, 'released', 1, [audit('sentinel', 'in-review', 'done', 2), audit('nova', 'done', 'released', 4)]),
  T(11, 'released', 1, [audit('sentinel', 'in-review', 'changes-requested', 2), audit('sentinel', 'in-review', 'done', 3), audit('nova', 'done', 'released', 7)]),
  T(12, 'released', 2, [audit('sentinel', 'in-review', 'done', 3), { author: 'me', human: true, createdAt: D(4), body: 'tweak' }, audit('nova', 'done', 'released', 5)]),
  T(13, 'ready', 5),
  T(14, 'in-review', 5),
  { number: 15, title: 'p', state: 'open', createdAt: D(5), comments: [], labels: ['type:prospect', 'track:market', 'pipeline:researched'] },
];

test('lead time is the median of created → released in days', () => {
  assert.equal(computeMetrics(board).leadTimeMedianDays, 3); // 3, 6, 3 days
});

test('first-pass approval = first review was an approval ÷ reviewed tickets', () => {
  const m = computeMetrics(board);
  assert.equal(m.reviewed, 3);
  assert.equal(m.firstPassRate, 2 / 3);
});

test('autonomy rate = released with no human comment ÷ released', () => {
  const m = computeMetrics(board);
  assert.equal(m.released, 3);
  assert.equal(m.autonomyRate, 2 / 3);
});

test('counts per status and pipeline stage', () => {
  const m = computeMetrics(board);
  assert.deepEqual(m.status, { released: 3, ready: 1, 'in-review': 1 });
  assert.deepEqual(m.pipeline, { researched: 1 });
});

test('empty board gives nulls, not NaN', () => {
  const m = computeMetrics([]);
  assert.equal(m.leadTimeMedianDays, null);
  assert.equal(m.firstPassRate, null);
  assert.equal(m.autonomyRate, null);
  assert.match(formatMetrics(m), /n\/a/);
});

test('formatMetrics prints every KPI', () => {
  const out = formatMetrics(computeMetrics(board));
  for (const s of ['Lead time', 'First-pass approval', 'Autonomy rate', 'released: 3', 'researched: 1']) assert.ok(out.includes(s), s);
});

test('CLI runs against the local backend and prints the report', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'metrics-'));
  fs.mkdirSync(path.join(dir, '.board'));
  fs.writeFileSync(path.join(dir, '.board', 'state.json'), JSON.stringify({ seq: 20, tickets: board }));
  const env = { ...process.env, BOARD_BACKEND: 'local', BOARD_ROOT: dir, CLAUDE_AGENT_ROLE: '', CI: '' };
  const out = execFileSync('node', [path.resolve('scripts/metrics.mjs')], { env, cwd: dir, encoding: 'utf8' });
  assert.match(out, /Lead time.*3/);
  assert.match(out, /released: 3/);
});

test('loadTickets fills in comments via show when list returns none (GitHub backend)', () => {
  const bare = board.map(t => ({ ...t, comments: [] }));
  const calls = [];
  const fake = (...args) => {
    calls.push(args.join(' '));
    if (args[0] === 'list') return args.includes('--closed') ? [] : bare;
    if (args[0] === 'show') return board.find(t => t.number === Number(args[1]));
    throw new Error('unexpected ' + args);
  };
  const tickets = loadTickets(fake);
  const m = computeMetrics(tickets);
  assert.equal(m.leadTimeMedianDays, 3);
  assert.equal(m.firstPassRate, 2 / 3);
  assert.equal(m.autonomyRate, 2 / 3);
  assert.ok(calls.includes('show 10 --json'));
  assert.ok(!calls.includes('show 15 --json'), 'prospects need no audit data');
});

test('tickets with no status label are not counted', () => {
  const m = computeMetrics([...board, { number: 30, title: 'x', state: 'closed', createdAt: D(1), comments: [], labels: ['type:chore', 'track:build'] }]);
  assert.equal(m.status['(none)'], undefined);
});
