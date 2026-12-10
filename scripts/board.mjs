#!/usr/bin/env node
// Board CLI: the ONLY way agents change ticket state. Spec: specs/05-board-protocol.md
// Backends: github (default, REST via `gh api`) or local (BOARD_BACKEND=local, JSON in .board/state.json) for dry runs and tests.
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
// GitHub backend over the REST API only (`gh api`): Claude Code cloud sessions cannot use GraphQL, so no `gh issue`/`gh pr`.
function repoSlug() {
  if (process.env.GH_REPO) return process.env.GH_REPO;
  let u = ''; try { u = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim(); } catch { /* no remote */ }
  const m = u.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/); if (!m) die(EXIT.usage, 'set GH_REPO=<owner/repo> or add a github origin remote');
  return m[1];
}
function api(method, p, data) {
  const args = ['api', '-X', method, `repos/${repoSlug()}/${p}`, '-H', 'Accept: application/vnd.github+json'];
  if (data !== undefined) args.push('--input', '-');
  const out = execFileSync('gh', args, { encoding: 'utf8', input: data === undefined ? '' : JSON.stringify(data), stdio: ['pipe', 'pipe', 'inherit'], maxBuffer: 64 << 20 });
  return out.trim() ? JSON.parse(out) : null;
}
function apiAll(p) {
  const all = []; const sep = p.includes('?') ? '&' : '?';
  for (let page = 1; ; page++) { const r = api('GET', `${p}${sep}per_page=100&page=${page}`); all.push(...r); if (r.length < 100) return all; }
}
const github = {
  norm(i, comments = []) { return { number: i.number, title: i.title, body: i.body || '', state: (i.state || 'open').toLowerCase(), createdAt: i.created_at, updatedAt: i.updated_at, labels: (i.labels || []).map(l => typeof l === 'string' ? l : l.name), comments: comments.map(c => ({ author: c.user?.login, body: c.body, createdAt: c.created_at, human: !/<!-- agent:/.test(c.body || '') })) }; },
  list() { return apiAll('issues?state=open').filter(i => !i.pull_request).map(i => this.norm(i)); },
  get(n) { const i = api('GET', `issues/${Number(n)}`); if (!i || i.pull_request) return null; return this.norm(i, apiAll(`issues/${Number(n)}/comments`)); },
  create(title, body, labels) { return api('POST', 'issues', { title, body, labels }).number; },
  setLabels(n, labels) { api('PUT', `issues/${Number(n)}/labels`, { labels }); },
  comment(n, body) { api('POST', `issues/${Number(n)}/comments`, { body }); },
  close(n) { api('PATCH', `issues/${Number(n)}`, { state: 'closed' }); },
  editBody(n, body) { api('PATCH', `issues/${Number(n)}`, { body }); },
  listClosed(label) { return api('GET', `issues?state=closed&labels=${encodeURIComponent(label)}&per_page=10`).filter(i => !i.pull_request).map(i => this.norm(i)); },
};
const B = process.env.BOARD_BACKEND === 'local' ? local : github;

const fmt = t => `#${t.number} [${core.statusOf(t) || '-'}] ${core.priorityOf(t)} ${core.trackOf(t)}${core.kindOf(t) === 'prospect' ? ' prospect' : ''} · ${t.title}`;
const readBody = () => opt['body-file'] ? fs.readFileSync(opt['body-file'], 'utf8') : (typeof opt.body === 'string' ? opt.body : '');
const lastHumanReply = t => { const c = (t.comments || []).at(-1); return c ? (c.human ?? c.author === 'human') : false; };

// ---------- commands
switch (cmd) {
  case 'list': {
    let ts = opt.closed ? (B.listClosed ? B.listClosed('type:' + (opt.type || 'meeting')) : B.list().filter(t => t.state === 'closed')) : B.list();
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
  case 'priority': {
    const r = role(), pri = pos[1]; if (!pos[0] || !pri) die(EXIT.usage, 'usage: priority <n> P1|P2|P3 --by nova|human --note "why"');
    if (!['nova', 'human'].includes(r)) die(EXIT.illegal, `${r} cannot change priorities`);
    if (!core.PRIORITIES.includes(pri)) die(EXIT.invalid, `bad priority ${pri}`);
    if (!opt.note || opt.note === true) die(EXIT.usage, 'missing --note (it becomes the audit trail)');
    const t = B.get(pos[0]); if (!t) die(EXIT.invalid, `no ticket ${pos[0]}`);
    const from = core.priorityOf(t); if (from === pri) { console.log(`#${t.number}: already ${pri}`); break; }
    B.setLabels(t.number, [...t.labels.filter(l => !l.startsWith('priority:')), 'priority:' + pri]);
    B.comment(t.number, `<!-- agent:${r} --> **priority ${from} → ${pri}** — ${opt.note}`);
    console.log(`#${t.number}: ${from} → ${pri}`);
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
  case 'pr': {
    // Pull requests over REST. Dry-run (local backend) has no PRs: review the branch with git diff instead.
    if (process.env.BOARD_BACKEND === 'local') die(EXIT.usage, 'no pull requests in dry-run mode: use git diff main...<branch>');
    const sub = pos[0], n = pos[1];
    const out = x => console.log(typeof x === 'string' ? x : JSON.stringify(x, null, 1));
    if (sub === 'create') {
      const r = role(); if (!['forge', 'scout', 'nova'].includes(r)) die(EXIT.illegal, `${r} does not open pull requests`);
      const head = opt.head || execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim();
      if (!/^agent\/\d+-/.test(head)) die(EXIT.invalid, `branch must be agent/<n>-<slug>, got ${head}`);
      const body = readBody(); if (!/Closes #\d+/.test(body)) die(EXIT.invalid, 'PR body must contain "Closes #<issue>"');
      const pr = api('POST', 'pulls', { title: opt.title, head, base: opt.base || 'main', body: `<!-- agent:${r} -->\n${body}`, draft: !!opt.draft });
      out(String(pr.number));
    } else if (sub === 'view') {
      const p = api('GET', `pulls/${Number(n)}`);
      out({ number: p.number, title: p.title, state: p.state, merged: p.merged, head: p.head.ref, sha: p.head.sha, labels: p.labels.map(l => l.name), body: p.body,
        comments: apiAll(`issues/${Number(n)}/comments`).map(c => ({ author: c.user?.login, createdAt: c.created_at, body: c.body })),
        reviews: apiAll(`pulls/${Number(n)}/reviews`).map(c => ({ author: c.user?.login, state: c.state, body: c.body })),
        review_comments: apiAll(`pulls/${Number(n)}/comments`).map(c => ({ path: c.path, line: c.line, body: c.body })) });
    } else if (sub === 'diff') {
      process.stdout.write(execFileSync('gh', ['api', `repos/${repoSlug()}/pulls/${Number(n)}`, '-H', 'Accept: application/vnd.github.diff'], { encoding: 'utf8', maxBuffer: 64 << 20 }));
    } else if (sub === 'checks') {
      const sha = api('GET', `pulls/${Number(n)}`).head.sha;
      const runs = api('GET', `commits/${sha}/check-runs?per_page=100`).check_runs;
      const state = !runs.length || runs.some(c => c.status !== 'completed') ? 'pending' : runs.every(c => ['success', 'skipped', 'neutral'].includes(c.conclusion)) ? 'pass' : 'fail';
      out(state + '\n' + runs.map(c => `${c.name}: ${c.status}/${c.conclusion || '-'} ${c.html_url}`).join('\n'));
    } else if (sub === 'find') {
      const re = new RegExp(`(Closes|Fixes|Resolves) #${Number(opt.issue)}\\b`, 'i');
      out(apiAll('pulls?state=all').filter(p => re.test(p.body || '')).map(p => `${p.number} ${p.state}${p.merged_at ? ' merged' : ''} ${p.head.ref}`).join('\n'));
    } else if (sub === 'comment') {
      const r = role(); const body = readBody(); if (!body) die(EXIT.usage, 'missing --body or --body-file');
      api('POST', `issues/${Number(n)}/comments`, { body: `<!-- agent:${r} -->\n${body}` }); out('ok');
    } else if (sub === 'approve-label') {
      if (role() !== 'sentinel') die(EXIT.illegal, 'only sentinel labels a PR approved');
      api('POST', `issues/${Number(n)}/labels`, { labels: ['approved-awaiting-merge'] }); out('ok');
    } else if (sub === 'merge') {
      if (role() !== 'sentinel') die(EXIT.illegal, 'only sentinel merges');
      if (JSON.parse(fs.readFileSync(new URL('../team.config.json', import.meta.url), 'utf8')).autonomy !== 'auto-merge') die(EXIT.illegal, 'autonomy is not auto-merge: label approved-awaiting-merge and let the owner merge');
      const p = api('GET', `pulls/${Number(n)}`);
      api('PUT', `pulls/${Number(n)}/merge`, { merge_method: 'squash' });
      api('DELETE', `git/refs/heads/${p.head.ref}`); out('merged');
    } else die(EXIT.usage, 'usage: pr <create|view|diff|checks|find|comment|approve-label|merge> ...');
    break;
  }
  default:
    console.log(`usage: board <list|show|new|move|priority|next|comment|find-request|log|pr> ... (see AGENTS.md)`);
    process.exit(cmd ? EXIT.usage : 0);
}
