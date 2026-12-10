// Run: node --test scripts/test/   (no network; uses the local backend)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as core from '../board-core.mjs';

const T = (n, labels, extra = {}) => ({ number: n, title: 't' + n, labels, createdAt: `2026-12-0${n % 9 + 1}T00:00:00Z`, comments: [], ...extra });
const GOOD = `## Problem\nx\n\n## Acceptance criteria\n- [ ] a\n- [ ] b\n\n## Size\nS\n`;

test('transition matrix: makers, reviewer, human', () => {
  const mv = (from, to, role, track = 'build') => core.canMove({ kind: 'work', track, from, to, role }).ok;
  assert.ok(mv('backlog', 'ready', 'nova'));
  assert.ok(!mv('backlog', 'ready', 'forge'));
  assert.ok(mv('ready', 'in-progress', 'forge'));
  assert.ok(!mv('ready', 'in-progress', 'scout'), 'scout is not the maker on build');
  assert.ok(mv('ready', 'in-progress', 'scout', 'market'));
  assert.ok(!mv('ready', 'in-progress', 'forge', 'market'));
  assert.ok(mv('in-progress', 'in-review', 'forge'));
  assert.ok(!mv('in-review', 'done', 'forge'), 'maker cannot approve own work');
  assert.ok(mv('in-review', 'done', 'sentinel'));
  assert.ok(mv('in-review', 'changes-requested', 'sentinel'));
  assert.ok(!mv('done', 'released', 'sentinel'));
  assert.ok(mv('done', 'changes-requested', 'human'), 'owner can send approved work back');
  assert.ok(!mv('done', 'changes-requested', 'sentinel'));
  assert.ok(mv('done', 'released', 'nova'));
  for (const r of ['nova', 'scout', 'forge', 'sentinel', 'human']) assert.ok(mv('in-progress', 'blocked', r));
  assert.ok(!mv('in-progress', 'closed', 'nova'));
  assert.ok(mv('in-progress', 'closed', 'human'));
  assert.equal(core.canMove({ kind: 'work', from: 'ready', to: 'nope', role: 'nova' }).code, 5);
  assert.equal(core.canMove({ kind: 'work', from: 'ready', to: 'ready', role: 'nova' }).code, 2);
});

test('nova unblocks only after a human reply', () => {
  assert.ok(!core.canMove({ kind: 'work', from: 'blocked', to: 'ready', role: 'nova', nonHumanCommenter: true }).ok);
  assert.ok(core.canMove({ kind: 'work', from: 'blocked', to: 'ready', role: 'nova', nonHumanCommenter: false }).ok);
});

test('prospect pipeline: only the human sends', () => {
  const mv = (from, to, role) => core.canMove({ kind: 'prospect', from, to, role }).ok;
  assert.ok(mv('identified', 'researched', 'scout'));
  assert.ok(mv('researched', 'draft-ready', 'scout'));
  for (const r of ['scout', 'nova', 'forge', 'sentinel']) assert.ok(!mv('draft-ready', 'sent', r));
  assert.ok(mv('draft-ready', 'sent', 'human'));
  assert.ok(mv('sent', 'draft-ready', 'nova'));
  assert.ok(!mv('in-conversation', 'won', 'scout'));
  assert.ok(mv('identified', 'blocked', 'nova'), 'prospects can be blocked (pricing questions)');
  assert.ok(core.canMove({ kind: 'prospect', from: 'blocked', to: 'draft-ready', role: 'nova', nonHumanCommenter: true }).ok === false);
  assert.ok(!mv('blocked', 'sent', 'nova'));
});

test('WIP limits per track', () => {
  const ts = [T(1, ['status:ready']), T(2, ['status:ready']), T(3, ['status:ready']), T(4, ['status:backlog']), T(5, ['status:ready', 'track:market'])];
  assert.equal(core.checkWip(ts, ts[3], 'ready').code, 3);
  assert.ok(core.checkWip(ts, T(6, ['status:backlog', 'track:market']), 'ready').ok);
  const ip = [T(1, ['status:in-progress']), T(2, ['status:ready'])];
  assert.equal(core.checkWip(ip, ip[1], 'in-progress').code, 3);
});

test('body validation', () => {
  assert.deepEqual(core.validateBody('feature', GOOD), []);
  assert.ok(core.validateBody('feature', '## Problem\nx').length >= 2);
  assert.ok(core.validateBody('feature', GOOD.replace('- [ ] b\n', '')).some(e => /2 acceptance/.test(e)));
  assert.ok(core.validateBody('feature', GOOD.replace('\nS\n', '\nL\n')).some(e => /S or M/.test(e)));
  assert.ok(core.validateBody('prospect', '## Organisation\nA').length === 2);
  assert.deepEqual(core.validateBody('digest', ''), []);
});

test('nextFor ordering', () => {
  const ts = [T(1, ['status:ready', 'priority:P3']), T(2, ['status:ready', 'priority:P1']), T(3, ['status:changes-requested', 'priority:P3']),
    T(4, ['status:ready', 'priority:P1', 'track:market']), T(5, ['status:in-review']), T(6, ['status:in-review'], { ciPending: true })];
  assert.equal(core.nextFor('forge', ts).number, 3, 'changes-requested first');
  assert.equal(core.nextFor('forge', ts.filter(t => t.number !== 3)).number, 2, 'then priority');
  assert.equal(core.nextFor('scout', ts).number, 4);
  assert.equal(core.nextFor('sentinel', ts).number, 5);
  assert.equal(core.nextFor('forge', [T(7, ['status:in-progress']), ...ts]).number, 7, 'resume first');
  assert.equal(core.nextFor('nova', ts), null);
});

test('relabel swaps status and owner', () => {
  const l = core.relabel({ labels: ['status:ready', 'owner:forge', 'type:feature', 'track:build'] }, 'in-review');
  assert.deepEqual(l.sort(), ['owner:sentinel', 'status:in-review', 'track:build', 'type:feature'].sort());
  const p = core.relabel({ labels: ['type:prospect', 'pipeline:researched'] }, 'draft-ready');
  assert.ok(p.includes('pipeline:draft-ready') && p.includes('owner:human'));
});

// ---------- CLI integration (local backend)
const CLI = path.resolve(import.meta.dirname, '../board.mjs');
function run(dir, args, envRole) {
  const env = { ...process.env, BOARD_BACKEND: 'local', BOARD_ROOT: dir, CI: '' };
  delete env.CLAUDE_AGENT_ROLE; if (envRole) env.CLAUDE_AGENT_ROLE = envRole;
  try { return { code: 0, out: execFileSync('node', [CLI, ...args], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() }; }
  catch (e) { return { code: e.status, out: (e.stdout || '') + (e.stderr || '') }; }
}

test('CLI: full happy path with audit trail and guards', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const bf = path.join(dir, 'b.md'); fs.writeFileSync(bf, GOOD + '\n## Source\nRequest-ID: 12\n');
  const n = run(dir, ['new', '--by', 'nova', '--title', 'Search', '--priority', 'P1', '--body-file', bf], 'nova').out;
  assert.equal(n, '1');
  assert.equal(run(dir, ['find-request', '12']).out, '1');
  assert.equal(run(dir, ['move', '1', 'ready', '--by', 'forge', '--note', 'x'], 'forge').code, 2, 'forge cannot groom');
  assert.equal(run(dir, ['move', '1', 'ready', '--by', 'nova'], 'nova').code, 1, 'note required');
  assert.equal(run(dir, ['move', '1', 'ready', '--by', 'nova', '--note', 'AC ok'], 'nova').code, 0);
  assert.equal(run(dir, ['move', '1', 'ready', '--by', 'forge', '--note', 'x'], 'nova').code, 2, 'role mismatch with env');
  assert.match(run(dir, ['next', '--for', 'forge'], 'forge').out, /#1/);
  assert.equal(run(dir, ['move', '1', 'in-progress', '--by', 'forge', '--note', 'claimed', '--expect', 'backlog'], 'forge').code, 4, 'stale check');
  assert.equal(run(dir, ['move', '1', 'in-progress', '--by', 'forge', '--note', 'claimed'], 'forge').code, 0);
  assert.equal(run(dir, ['move', '1', 'in-review', '--by', 'forge', '--note', 'PR'], 'forge').code, 0);
  assert.equal(run(dir, ['move', '1', 'done', '--by', 'forge', '--note', 'lgtm'], 'forge').code, 2);
  assert.equal(run(dir, ['move', '1', 'changes-requested', '--by', 'sentinel', '--note', 'missing edge case'], 'sentinel').code, 0);
  assert.equal(run(dir, ['move', '1', 'blocked', '--by', 'forge', '--note', 'no question'], 'forge').code, 5);
  assert.equal(run(dir, ['move', '1', 'in-progress', '--by', 'forge', '--note', 'fixing'], 'forge').code, 0);
  assert.equal(run(dir, ['move', '1', 'in-review', '--by', 'forge', '--note', 'fixed'], 'forge').code, 0);
  assert.equal(run(dir, ['move', '1', 'done', '--by', 'sentinel', '--note', '2/2 AC verified'], 'sentinel').code, 0);
  assert.equal(run(dir, ['move', '1', 'released', '--by', 'nova', '--note', 'changelog'], 'nova').code, 0);
  const t = JSON.parse(run(dir, ['show', '1', '--json']).out);
  assert.equal(t.state, 'closed');
  assert.ok(t.labels.includes('status:released'));
  assert.ok(t.comments.length >= 8 && t.comments.every(c => /<!-- agent:/.test(c.body)));
  assert.equal(run(dir, ['new', '--by', 'human', '--title', 'x', '--body-file', bf], 'nova').code, 2, 'agent cannot be human');
  assert.equal(run(dir, ['log', '--by', 'nova', '--line', 'RUN nova ok'], 'nova').code, 0);
});

test('CLI: third review rejection forces escalation', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const bf = path.join(dir, 'b.md'); fs.writeFileSync(bf, GOOD);
  run(dir, ['new', '--by', 'nova', '--title', 'X', '--body-file', bf], 'nova');
  run(dir, ['move', '1', 'ready', '--by', 'nova', '--note', 'ok'], 'nova');
  for (let i = 0; i < 2; i++) {
    run(dir, ['move', '1', 'in-progress', '--by', 'forge', '--note', 'go'], 'forge');
    run(dir, ['move', '1', 'in-review', '--by', 'forge', '--note', 'pr'], 'forge');
    if (i < 1) assert.equal(run(dir, ['move', '1', 'changes-requested', '--by', 'sentinel', '--note', 'no'], 'sentinel').code, 0);
  }
  assert.equal(run(dir, ['move', '1', 'changes-requested', '--by', 'sentinel', '--note', 'no'], 'sentinel').code, 0);
  run(dir, ['move', '1', 'in-progress', '--by', 'forge', '--note', 'go'], 'forge');
  run(dir, ['move', '1', 'in-review', '--by', 'forge', '--note', 'pr'], 'forge');
  assert.equal(run(dir, ['move', '1', 'changes-requested', '--by', 'sentinel', '--note', 'no'], 'sentinel').code, 2);
  assert.equal(run(dir, ['move', '1', 'blocked', '--by', 'sentinel', '--note', 'Third rejection: should we narrow the scope?'], 'sentinel').code, 0);
});

test('path guard flags human-owned paths', async () => {
  const { violations } = await import('../path-guard.mjs');
  assert.deepEqual(violations(['app/src/index.js', 'AGENTS.md', '.claude/agents/forge.md', 'specs/02-requirements.md', 'practice/profile.md', 'practice/market-map.md', '.github/workflows/ci.yml']),
    ['AGENTS.md', '.claude/agents/forge.md', 'specs/02-requirements.md', 'practice/profile.md', '.github/workflows/ci.yml']);
});

test('CLI: priority changes are nova/human only and audited', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const env = { ...process.env, BOARD_BACKEND: 'local', BOARD_STATE: path.join(dir, 'state.json'), CLAUDE_AGENT_ROLE: '' };
  const cli = (...a) => execFileSync('node', [path.resolve('scripts/board.mjs'), ...a], { env, cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const f = path.join(dir, 'b.md'); fs.writeFileSync(f, GOOD);
  const n = cli('new', '--by', 'nova', '--title', 'x', '--type', 'feature', '--track', 'build', '--priority', 'P3', '--body-file', f).trim();
  assert.match(cli('priority', n, 'P1', '--by', 'human', '--note', 'stand-up: deadline'), /P3 → P1/);
  assert.throws(() => cli('priority', n, 'P2', '--by', 'forge', '--note', 'x'));
  const t = JSON.parse(cli('show', n, '--json'));
  assert.ok(t.labels.includes('priority:P1') && !t.labels.includes('priority:P3'));
});
