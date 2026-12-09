#!/usr/bin/env node
// Board CLI: the ONLY way agents change ticket state. Spec: specs/05-board-protocol.md
// Backends: github (default, via `gh`) or local (BOARD_BACKEND=local, JSON in .board/state.json) for dry runs and tests.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as core from './board-core.mjs';

const EXIT = { ok: 0, usage: 1, illegal: 2, wip: 3, stale: 4, invalid: 5 };
const die = (code, msg) => { console.error(`board: ${msg}`); process.exit(code); };

// ---------- args
const argv = process.argv.slice(2);
const cmd = argv[0];
const pos = [], opt = {};
for (let i = 1; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; opt[k] = v; }
  else pos.push(argv[i]);
}

// ---------- identity
function role() {
  const r = opt.by || opt.for || process.env.CLAUDE_AGENT_ROLE;
  if (!r) die(EXIT.usage, 'missing --by <role>');
  if (!core.ROLES.includes(r)) die(EXIT.invalid, `unknown role "${r}"`);
  const env = process.env.CLAUDE_AGENT_ROLE;
  if (env && r !== env) die(EXIT.illegal, `role mismatch: running as ${env}, --by ${r}`);
  if (r === 'human' && (env || process.env.CI === 'true')) die(EXIT.illegal, 'agents cannot act as human');
  return r;
}

// ---------- backends
const ROOT = process.env.BOARD_ROOT || process.cwd();
const local = {
  file: path.join(ROOT, '.board', 'state.json'),
  load() { try { return JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { return { seq: 0, tickets: [] }; } },
  save(s) { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(s, null, 1)); },
  list() { return this.load().tickets; },
  get(n) { return this.list().find(t => t.number === Number(n)); },
  create(title, body, labels) { const s = this.load(); const t = { number: ++s.seq, title, body, labels, state: 'open', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), comments: [] }; s.tickets.push(t); this.save(s); return t.number; },
  update(n, fn) { const s = this.load(); const t = s.tickets.find(x => x.number === Number(n)); fn(t); t.updatedAt = new Date().toISOString(); this.save(s); },
  setLabels(n, labels) { this.update(n, t => { t.labels = labels; }); },
  comment(n, body, author = process.env.CLAUDE_AGENT_ROLE ? 'agent' : 'human') { this.update(n, t => t.comments.push({ author, body, createdAt: new Date().toISOString() })); },
  close(n) { this.update(n, t => { t.state = 'closed'; }); },
  editBody(n, body) { this.update(n, t => { t.body = body; }); },
};
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const github = {
  norm(i) { return { number: i.number, title: i.title, body: i.body, state: (i.state || 'OPEN').toLowerCase(), createdAt: i.createdAt, updatedAt: i.updatedAt, labels: (i.labels || []).map(l => l.name), comments: (i.comments || []).map(c => ({ author: c.author?.login, body: c.body, createdAt: c.createdAt, human: !/<!-- agent:/.test(c.body) })) }; },
  list() { return JSON.parse(gh('issue', 'list', '--state', 'open', '--limit', '500', '--json', 'number,title,body,labels,createdAt,updatedAt,state')).map(i => this.norm(i)); },
  get(n) { return this.norm(JSON.parse(gh('issue', 'view', String(n), '--json', 'number,title,body,labels,createdAt,updatedAt,state,comments'))); },
  create(title, body, labels) { const url = gh('issue', 'create', '--title', title, '--body', body, ...labels.flatMap(l => ['--label', l])).trim(); return Number(url.split('/').pop()); },
  setLabels(n, labels) { const cur = this.get(n).labels; const add = labels.filter(l => !cur.includes(l)), rm = cur.filter(l => !labels.includes(l)); if (add.length || rm.length) gh('issue', 'edit', String(n), ...add.flatMap(l => ['--add-label', l]), ...rm.flatMap(l => ['--remove-label', l])); },
  comment(n, body) { gh('issue', 'comment', String(n), '--body', body); },
  close(n) { gh('issue', 'close', String(n)); },
  editBody(n, body) { gh('issue', 'edit', String(n), '--body', body); },
};
const B = process.env.BOARD_BACKEND === 'local' ? local : github;

const fmt = t => `#${t.number} [${core.statusOf(t) || '-'}] ${core.priorityOf(t)} ${core.trackOf(t)}${core.kindOf(t) === 'prospect' ? ' prospect' : ''} · ${t.title}`;
const readBody = () => opt['body-file'] ? fs.readFileSync(opt['body-file'], 'utf8') : (typeof opt.body === 'string' ? opt.body : '');
const lastHumanReply = t => { const c = (t.comments || []).at(-1); return c ? (c.human ?? c.author === 'human') : false; };

// ---------- commands
switch (cmd) {
  case 'list': {
    let ts = B.list();
    if (opt.status) ts = ts.filter(t => core.statusOf(t) === opt.status);
    if (opt.kind) ts = ts.filter(t => core.kindOf(t) === opt.kind);
    if (opt.track) ts = ts.filter(t => core.trackOf(t) === opt.track);
    if (opt.type) ts = ts.filter(t => (t.labels || []).includes('type:' + opt.type));
    if (opt.json) { console.log(JSON.stringify(ts, null, 1)); break; }
    const order = [...core.WORK, ...core.PIPE];
    ts.sort((a, b) => order.indexOf(core.statusOf(a)) - order.indexOf(core.statusOf(b)) || a.number - b.number);
    console.log(ts.map(fmt).join('\n') || '(empty)');
    const s = core.summary(ts); console.log('\nwork: ' + JSON.stringify(s.work) + '\nprospects: ' + JSON.stringify(s.prospect));
    break;
  }
  case 'show': {
    const t = B.get(pos[0]); if (!t) die(EXIT.invalid, `no ticket ${pos[0]}`);
    if (opt.json) { console.log(JSON.stringify(t, null, 1)); break; }
    console.log(fmt(t) + '\nlabels: ' + t.labels.join(', ') + '\n\n' + t.body + '\n\n--- comments ---\n' + (t.comments || []).map(c => `[${c.createdAt}] ${c.body}`).join('\n\n'));
    break;
  }
  case 'new': {
    const r = role(), type = opt.type || 'feature', track = opt.track || (type === 'prospect' || type === 'research' ? 'market' : 'build');
    const title = opt.title; if (!title || title === true) die(EXIT.usage, 'missing --title');
    if (!core.TYPES.includes(type)) die(EXIT.invalid, `unknown type ${type}`);
    if (!core.TRACKS.includes(track)) die(EXIT.invalid, `unknown track ${track}`);
    const pri = opt.priority || 'P3'; if (!core.PRIORITIES.includes(pri)) die(EXIT.invalid, `bad priority ${pri}`);
    const body = readBody();
    const errs = core.validateBody(type, body); if (errs.length) die(EXIT.invalid, 'invalid body:\n  - ' + errs.join('\n  - '));
    const kind = type === 'prospect' ? 'prospect' : 'work';
    const first = kind === 'prospect' ? 'identified' : (['digest', 'meeting', 'decision', 'runlog'].includes(type) ? null : 'backlog');
    if (first) { const c = core.canMove({ kind, track, from: '(new)', to: first, role: r }); if (!c.ok) die(c.code, c.reason); }
    const proto = { labels: ['type:' + type, 'track:' + track, 'priority:' + pri] };
    const labels = first ? core.relabel(proto, first) : proto.labels;
    const n = B.create(title, body, labels);
    B.comment(n, core.auditComment(r, '(new)', first || type, opt.note || 'created'));
    console.log(n);
    break;
  }
  case 'move': {
    const r = role(), to = pos[1]; if (!pos[0] || !to) die(EXIT.usage, 'usage: move <n> <status> --by <role> --note "..."');
    if (!opt.note || opt.note === true) die(EXIT.usage, 'missing --note (it becomes the audit trail)');
    const t = B.get(pos[0]); if (!t) die(EXIT.invalid, `no ticket ${pos[0]}`);
    if (opt.expect && core.statusOf(t) !== opt.expect) die(EXIT.stale, `stale: #${t.number} is ${core.statusOf(t)}, expected ${opt.expect}`);
    const kind = core.kindOf(t), from = core.statusOf(t) || '(new)';
    const c = core.canMove({ kind, track: core.trackOf(t), from, to, role: r, nonHumanCommenter: !lastHumanReply(t) }); if (!c.ok) die(c.code, c.reason);
    if (to === 'blocked' && !/\?/.test(opt.note)) die(EXIT.invalid, 'a move to blocked needs a question in --note');
    if (to === 'in-review' && !opt.pr && process.env.BOARD_BACKEND !== 'local') die(EXIT.invalid, 'in-review needs --pr <number>');
    const all = B.list(); const w = core.checkWip(all, t, to); if (!w.ok) die(w.code, w.reason);
    if (to === 'changes-requested' && core.reviewRounds(t) + 1 >= core.MAX_REVIEW_ROUNDS) die(EXIT.illegal, `review round ${core.MAX_REVIEW_ROUNDS} reached: move #${t.number} to blocked with a question for the human instead`);
    const fresh = B.get(t.number); if (core.statusOf(fresh) !== core.statusOf(t)) die(EXIT.stale, `stale: #${t.number} changed to ${core.statusOf(fresh)} meanwhile`);
    B.setLabels(t.number, core.relabel(t, to));
    B.comment(t.number, core.auditComment(r, from, to, opt.note, opt.pr));
    if (to === 'closed' || to === 'released' || ['won', 'lost'].includes(to)) B.close(t.number);
    console.log(`#${t.number}: ${from} → ${to}`);
    break;
  }
  case 'next': {
    const r = role(); const t = core.nextFor(r, B.list());
    console.log(t ? (opt.json ? JSON.stringify(t) : fmt(t)) : '');
    break;
  }
  case 'comment': {
    const r = role(); const body = readBody(); if (!body) die(EXIT.usage, 'missing --body or --body-file');
    B.comment(pos[0], `<!-- agent:${r} --> ${body}`); console.log('ok');
    break;
  }
  case 'find-request': {
    const id = pos[0]; const t = B.list().find(x => new RegExp(`Request-ID:[^\\n]*\\b${id}\\b`).test(x.body || ''));
    console.log(t ? t.number : '');
    break;
  }
  case 'log': {
    const r = role(), line = opt.line; if (!line || line === true) die(EXIT.usage, 'missing --line');
    let rl = B.list().find(t => (t.labels || []).includes('type:runlog'));
    const n = rl ? rl.number : B.create('Agent run log', 'Every agent appends its RUN line here (newest last).', ['type:runlog', 'track:ops', 'priority:P3']);
    B.comment(n, `<!-- agent:${r} --> ${line}`); console.log('ok');
    break;
  }
  default:
    console.log(`usage: board <list|show|new|move|next|comment|find-request|log> ... (see AGENTS.md)`);
    process.exit(cmd ? EXIT.usage : 0);
}
