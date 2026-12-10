// Pure board logic: no I/O. Spec: specs/05-board-protocol.md (+ 11-operating-model.md for the market track).

export const ROLES = ['nova', 'scout', 'forge', 'sentinel', 'human'];
export const AGENT_ROLES = ROLES.filter(r => r !== 'human');

/** Work tickets (track:build = Forge, track:market = Scout) */
export const WORK = ['backlog', 'ready', 'in-progress', 'in-review', 'changes-requested', 'done', 'released', 'blocked'];
/** Prospect pipeline (type:prospect) */
export const PIPE = ['identified', 'researched', 'draft-ready', 'sent', 'in-conversation', 'won', 'lost', 'parked', 'blocked'];

export const PRIORITIES = ['P1', 'P2', 'P3'];
export const TYPES = ['feature', 'bug', 'chore', 'research', 'case-study', 'digest', 'meeting', 'decision', 'prospect', 'runlog'];
export const TRACKS = ['build', 'market', 'ops'];
export const WIP = { ready: 3, 'in-progress': 1 }; // per track
export const MAX_REVIEW_ROUNDS = 3;

// [from, to, allowed roles]; 'maker' = forge on track:build, scout on track:market; '*' = any status
const WORK_RULES = [
  ['(new)', 'backlog', ['nova', 'human']],
  ['backlog', 'ready', ['nova', 'human']],
  ['ready', 'backlog', ['nova', 'human']],
  ['ready', 'in-progress', ['maker']],
  ['changes-requested', 'in-progress', ['maker']],
  ['in-progress', 'ready', ['nova', 'human']],          // lease timeout / de-scope
  ['in-progress', 'in-review', ['maker']],
  ['in-review', 'done', ['sentinel', 'human']],
  ['in-review', 'changes-requested', ['sentinel', 'human']],
  ['done', 'released', ['nova', 'human']],
  ['done', 'changes-requested', ['human']],           // the owner rejects approved work before merging
  ['*', 'blocked', ['nova', 'scout', 'forge', 'sentinel', 'human']],
  ['blocked', 'backlog', ['nova', 'human']],
  ['blocked', 'ready', ['nova', 'human']],
  ['*', 'closed', ['human']],
  ['backlog', 'closed', ['nova', 'human']],
];
const PIPE_RULES = [
  ['(new)', 'identified', ['scout', 'nova', 'human']],
  ['identified', 'researched', ['scout', 'human']],
  ['researched', 'draft-ready', ['scout', 'human']],
  ['draft-ready', 'sent', ['human']],                    // only you send
  ['sent', 'draft-ready', ['nova', 'human']],            // follow-up due
  ['sent', 'in-conversation', ['human']],
  ['in-conversation', 'won', ['human']],
  ['in-conversation', 'lost', ['human']],
  ['*', 'parked', ['scout', 'nova', 'human']],
  ['parked', 'identified', ['nova', 'human']],
  ['*', 'blocked', ['nova', 'scout', 'forge', 'sentinel', 'human']],      // a question for the owner (e.g. pricing)
  ['blocked', 'identified', ['nova', 'human']],
  ['blocked', 'researched', ['nova', 'human']],
  ['blocked', 'draft-ready', ['nova', 'human']],
  ['blocked', 'parked', ['nova', 'human']],
];

export const kindOf = t => (t.labels || []).includes('type:prospect') ? 'prospect' : 'work';
export const labelValue = (t, prefix) => { const l = (t.labels || []).find(x => x.startsWith(prefix + ':')); return l ? l.slice(prefix.length + 1) : null; };
export const statusOf = t => labelValue(t, kindOf(t) === 'prospect' ? 'pipeline' : 'status');
export const trackOf = t => labelValue(t, 'track') || 'build';
export const priorityOf = t => labelValue(t, 'priority') || 'P3';
export const makerFor = track => track === 'market' ? 'scout' : track === 'build' ? 'forge' : 'human';

export function canMove({ kind, track = 'build', from, to, role, nonHumanCommenter = false }) {
  if (!ROLES.includes(role)) return { ok: false, code: 5, reason: `unknown role "${role}"` };
  const states = kind === 'prospect' ? PIPE : WORK;
  if (to !== 'closed' && !states.includes(to)) return { ok: false, code: 5, reason: `unknown status "${to}" for ${kind}` };
  if (from === to) return { ok: false, code: 2, reason: `already ${to}` };
  const rules = kind === 'prospect' ? PIPE_RULES : WORK_RULES;
  const hit = rules.filter(([f, t2]) => t2 === to && (f === from || (f === '*' && from !== '(new)')));
  if (!hit.length) return { ok: false, code: 2, reason: `no transition ${from} → ${to}` };
  const allowed = new Set(hit.flatMap(([, , r]) => r).map(r => r === 'maker' ? makerFor(track) : r));
  if (!allowed.has(role)) return { ok: false, code: 2, reason: `${role} may not move ${from} → ${to} (allowed: ${[...allowed].join(', ')})` };
  if (from === 'blocked' && role === 'nova' && nonHumanCommenter) return { ok: false, code: 2, reason: 'nova may unblock only after a human replied' };
  return { ok: true };
}

export function checkWip(tickets, ticket, to) {
  const lim = WIP[to]; if (!lim || kindOf(ticket) !== 'work') return { ok: true };
  const tr = trackOf(ticket);
  const n = tickets.filter(t => t.number !== ticket.number && kindOf(t) === 'work' && trackOf(t) === tr && statusOf(t) === to).length;
  return n >= lim ? { ok: false, code: 3, reason: `WIP limit: ${to} already has ${n}/${lim} on track:${tr}` } : { ok: true };
}

export function ownerFor(kind, status, track = 'build') {
  if (kind === 'prospect') return { identified: 'scout', researched: 'scout', 'draft-ready': 'human', sent: 'human', 'in-conversation': 'human', blocked: 'human' }[status] || null;
  return { backlog: 'nova', ready: makerFor(track), 'in-progress': makerFor(track), 'changes-requested': makerFor(track), 'in-review': 'sentinel', done: 'nova', blocked: 'human' }[status] || null;
}

const section = (body, name) => { const m = new RegExp(`^##\\s+${name}\\s*$([\\s\\S]*?)(?=^##\\s|$(?![\\s\\S]))`, 'mi').exec(body || ''); return m ? m[1].trim() : null; };

export function validateBody(type, body) {
  const errs = [];
  if (['feature', 'bug', 'chore', 'research', 'case-study'].includes(type)) {
    for (const s of ['Problem', 'Acceptance criteria', 'Size']) if (!section(body, s)) errs.push(`missing "## ${s}" section`);
    const ac = section(body, 'Acceptance criteria') || '';
    if ((ac.match(/^- \[ \]/gm) || []).length < 2) errs.push('need at least 2 acceptance criteria as "- [ ] ..."');
    const size = (section(body, 'Size') || '').trim();
    if (size && !/^(S|M)\b/.test(size)) errs.push('Size must be S or M (split anything larger)');
  }
  if (type === 'prospect') for (const s of ['Organisation', 'Why they may need evaluation', 'Sources']) if (!section(body, s)) errs.push(`missing "## ${s}" section`);
  return errs;
}

const prioRank = t => PRIORITIES.indexOf(priorityOf(t));
const age = t => Date.parse(t.createdAt || 0);
const byPrioAge = (a, b) => prioRank(a) - prioRank(b) || age(a) - age(b);

/** The single next work item a role should take, or null. */
export function nextFor(role, tickets) {
  const work = tickets.filter(t => kindOf(t) === 'work' && t.state !== 'closed');
  if (role === 'forge' || role === 'scout') {
    const mine = work.filter(t => makerFor(trackOf(t)) === role);
    return mine.filter(t => statusOf(t) === 'in-progress').sort(byPrioAge)[0]
      || mine.filter(t => statusOf(t) === 'changes-requested').sort(byPrioAge)[0]
      || mine.filter(t => statusOf(t) === 'ready').sort(byPrioAge)[0] || null;
  }
  if (role === 'sentinel') return work.filter(t => statusOf(t) === 'in-review' && t.ciPending !== true).sort((a, b) => age(a) - age(b))[0] || null;
  return null;
}

export function reviewRounds(t) { return (t.comments || []).filter(c => /<!-- agent:sentinel -->\s*\*\*in-review → changes-requested\*\*/.test(c.body)).length; }

export function auditComment(role, from, to, note, pr) {
  return `<!-- agent:${role} --> **${from} → ${to}**${pr ? ` (PR #${pr})` : ''}: ${note || ''}`.trim();
}

/** Labels to set after a move: replaces status/pipeline + owner labels. */
export function relabel(ticket, to) {
  const kind = kindOf(ticket), pre = kind === 'prospect' ? 'pipeline:' : 'status:';
  const keep = (ticket.labels || []).filter(l => !l.startsWith(pre) && !l.startsWith('owner:'));
  const owner = ownerFor(kind, to, trackOf(ticket));
  return [...keep, ...(to === 'closed' ? [] : [pre + to]), ...(owner ? ['owner:' + owner] : [])];
}

export function summary(tickets) {
  const out = { work: {}, prospect: {} };
  for (const t of tickets) { if (t.state === 'closed') continue; const k = kindOf(t), s = statusOf(t) || '(none)'; out[k][s] = (out[k][s] || 0) + 1; }
  return out;
}
