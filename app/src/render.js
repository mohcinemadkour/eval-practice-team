// Server-rendered HTML. No JavaScript, no external assets. Every user string goes through esc().

import { content as defaultContent, isPlaceholder } from './content.js';
import { LIMITS, STAGES, SYSTEM_TYPES } from './validate.js';

/**
 * Escape a value for HTML text and attribute contexts.
 * @param {unknown} value
 */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SYSTEM_TYPE_LABELS = /** @type {Record<string, string>} */ ({
  rag: 'RAG / retrieval',
  agent: 'Agent',
  chatbot: 'Chatbot / assistant',
  classifier: 'Classifier',
  extraction: 'Extraction',
  other: 'Other'
});
const STAGE_LABELS = /** @type {Record<string, string>} */ ({
  idea: 'Idea',
  prototype: 'Prototype',
  production: 'In production'
});
const STATUS_LABELS = /** @type {Record<string, string>} */ ({
  new: 'New',
  triaged: 'Triaged',
  planned: 'Review planned',
  answered: 'Answered',
  declined: 'Declined'
});

const CSS = `
:root{--bg:#f7f7f5;--card:#fff;--ink:#1d1d1f;--muted:#5b5b66;--line:#e2e2e8;--accent:#2f5bd3;--accent-ink:#fff;--ok:#1f7a4d;--err:#b42318;--focus:#ffbf47}
*{box-sizing:border-box}
html{font-size:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:1rem/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.skip{position:absolute;left:-999px}.skip:focus{left:1rem;top:1rem;background:#fff;padding:.5rem;z-index:1}
.wrap{max-width:60rem;margin:0 auto;padding:1.5rem 1rem 3rem}
header.site{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding-bottom:1rem;border-bottom:1px solid var(--line)}
.brand{font-weight:700;letter-spacing:.01em}
.hero{padding:2rem 0 1rem}
.hero h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.2;margin:0 0 .75rem}
.lead{font-size:1.15rem;color:var(--muted);max-width:42rem}
ol.steps{padding-left:1.25rem;color:var(--muted)}
.owner{color:var(--muted);font-size:.95rem}
.btn{display:inline-block;background:var(--accent);color:var(--accent-ink);border:0;border-radius:.5rem;padding:.65rem 1.1rem;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}
.btn:hover{filter:brightness(1.08)}
.btn.secondary{background:transparent;color:var(--accent);border:1px solid var(--accent)}
.grid{display:grid;gap:1.5rem;grid-template-columns:1fr}
@media(min-width:56rem){.grid{grid-template-columns:1.1fr .9fr}}
.card{background:var(--card);border:1px solid var(--line);border-radius:.75rem;padding:1.25rem}
h2{font-size:1.3rem;margin:0 0 1rem}
fieldset{border:0;margin:0 0 1rem;padding:0}
legend{font-weight:700;margin-bottom:.5rem;padding:0}
label{display:block;font-weight:600;margin:.75rem 0 .25rem}
.hint{display:block;font-weight:400;color:var(--muted);font-size:.875rem}
input[type=text],input[type=email],select,textarea{width:100%;padding:.55rem .65rem;border:1px solid #b9b9c6;border-radius:.4rem;font:inherit;background:#fff;color:inherit}
textarea{min-height:8rem;resize:vertical}
.row{display:grid;gap:0 1rem;grid-template-columns:1fr 1fr}
.check{display:flex;gap:.5rem;align-items:flex-start;font-weight:400;margin:.75rem 0}
.check input{margin-top:.3rem}
.privacy{background:#f1f4fb;border-left:4px solid var(--accent);padding:.75rem 1rem;font-size:.9rem;color:#33334a;margin:.5rem 0 1rem;border-radius:.25rem}
.notice{padding:.85rem 1rem;border-radius:.5rem;margin:1rem 0}
.notice.ok{background:#e8f5ee;border:1px solid #b5dcc6;color:var(--ok)}
.notice.err{background:#fdecea;border:1px solid #f3c1bc;color:var(--err)}
.notice ul{margin:.25rem 0 0;padding-left:1.25rem}
.board{list-style:none;margin:0;padding:0}
.item{display:flex;gap:1rem;padding:1rem 0;border-top:1px solid var(--line)}
.item:first-child{border-top:0}
.vote{display:flex;flex-direction:column;align-items:center;min-width:3.5rem}
.vote .count{font-weight:700;font-size:1.2rem}
.vote button{font-size:.8rem;padding:.3rem .55rem}
.item h3{font-size:1.05rem;margin:0 0 .25rem;overflow-wrap:anywhere}
.item p{margin:.25rem 0;color:#33334a;white-space:pre-line;overflow-wrap:anywhere}
.tags{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.35rem}
.tag{font-size:.75rem;background:#eef0f6;border-radius:999px;padding:.1rem .55rem;color:#3a3a50}
.tag.status{background:#e6ecfb;color:#23409a}
.note{font-size:.9rem;color:var(--muted)}
.empty{color:var(--muted);font-style:italic}
footer{margin-top:3rem;color:var(--muted);font-size:.85rem}
@media(max-width:30rem){.row{grid-template-columns:1fr}}
`;

/**
 * @param {Record<string,string>} labels
 * @param {string} value
 */
function label(labels, value) {
  return labels[value] || value;
}

/**
 * @param {string[]} values
 * @param {Record<string,string>} labels
 * @param {string} selected
 */
function options(values, labels, selected) {
  return values
    .map(
      (v) =>
        `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(label(labels, v))}</option>`
    )
    .join('');
}

/**
 * @param {import('./db.js').PublicRequest} r
 */
function renderItem(r) {
  const note = r.status_note
    ? `<p class="note"><strong>Update:</strong> ${esc(r.status_note)}</p>`
    : '';
  const desc = r.description ? `<p>${esc(r.description)}</p>` : '';
  const votes = Number(r.votes) || 0;
  return `<li class="item" id="request-${esc(r.id)}">
<form class="vote" method="post" action="/api/requests/${esc(r.id)}/vote">
<span class="count" aria-label="${votes} ${votes === 1 ? 'vote' : 'votes'}">${votes}</span>
<button class="btn secondary" type="submit" aria-label="Upvote: ${esc(r.title)}">+1</button>
</form>
<div>
<h3>${esc(r.title)}</h3>
${desc}
<div class="tags"><span class="tag">${esc(label(SYSTEM_TYPE_LABELS, r.system_type))}</span><span class="tag">${esc(label(STAGE_LABELS, r.stage))}</span><span class="tag status">${esc(label(STATUS_LABELS, r.status))}</span></div>
${note}
</div>
</li>`;
}

/**
 * @typedef {object} PageOptions
 * @property {import('./db.js').PublicRequest[]} requests
 * @property {boolean} [submitted]
 * @property {{field: string, message: string}[]} [errors]
 * @property {Record<string, unknown>} [values]  previous form values (re-displayed, escaped)
 * @property {import('./content.js').Content} [content]
 */

/**
 * Render the single page.
 * @param {PageOptions} opts
 */
export function renderPage(opts) {
  const c = opts.content || defaultContent;
  const values = opts.values || {};
  /** @param {string} k */
  const v = (k) => (typeof values[k] === 'string' ? /** @type {string} */ (values[k]) : '');
  const isPublicChecked =
    !('is_public' in values) || ['1', 'true', 'on'].includes(String(values.is_public));
  const consentChecked = ['1', 'true', 'on'].includes(String(values.consent));

  const ownerName = isPlaceholder(c.ownerName) ? '' : c.ownerName;
  const ownerBio = isPlaceholder(c.ownerBio) ? '' : c.ownerBio;
  const owner =
    ownerName || ownerBio
      ? `<p class="owner">${ownerName ? `Run by <strong>${esc(ownerName)}</strong>. ` : ''}${esc(ownerBio)}</p>`
      : '';
  const bookCall = /^https:\/\//i.test(c.bookCallUrl || '')
    ? `<p><a class="btn secondary" href="${esc(c.bookCallUrl)}" rel="noopener noreferrer">Book a call</a></p>`
    : '';

  const submitted = opts.submitted
    ? `<div class="notice ok" role="status"><strong>Thank you, your question was submitted.</strong> If you marked it public, it appears on the board below.</div>`
    : '';
  const errors =
    opts.errors && opts.errors.length
      ? `<div class="notice err" role="alert" id="form-errors"><strong>Please fix the following:</strong><ul>${opts.errors
          .map((e) => `<li>${esc(e.field)}: ${esc(e.message)}</li>`)
          .join('')}</ul></div>`
      : '';

  const board = opts.requests.length
    ? `<ol class="board">${opts.requests.map(renderItem).join('')}</ol>`
    : `<p class="empty">No public questions yet. Be the first to submit one.</p>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.siteName)}: ${esc(c.headline)}</title>
<meta name="description" content="${esc(c.offer)}">
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<header class="site"><span class="brand">${esc(c.siteName)}</span><a href="#submit">Submit a question</a></header>
<main id="main">
<section class="hero" aria-labelledby="headline">
<h1 id="headline">${esc(c.headline)}</h1>
<p class="lead">${esc(c.offer)}</p>
<ol class="steps">${c.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
${owner}${bookCall}
</section>
${submitted}
<div class="grid">
<section class="card" id="submit" aria-labelledby="submit-h">
<h2 id="submit-h">Describe your evaluation problem</h2>
${errors}
<form method="post" action="/api/requests">
<fieldset>
<legend>Your question</legend>
<label for="title">Title <span class="hint">Required, ${LIMITS.titleMin} to ${LIMITS.titleMax} characters.</span></label>
<input type="text" id="title" name="title" required minlength="${LIMITS.titleMin}" maxlength="${LIMITS.titleMax}" value="${esc(v('title'))}">
<label for="description">Description <span class="hint">What does the system do, what have you tried, what are you unsure about? Leave out confidential details.</span></label>
<textarea id="description" name="description" maxlength="${LIMITS.description}">${esc(v('description'))}</textarea>
<div class="row">
<div><label for="system_type">System type</label>
<select id="system_type" name="system_type">${options(SYSTEM_TYPES, SYSTEM_TYPE_LABELS, v('system_type') || 'other')}</select></div>
<div><label for="stage">Stage</label>
<select id="stage" name="stage">${options(STAGES, STAGE_LABELS, v('stage') || 'prototype')}</select></div>
</div>
<input type="hidden" name="is_public" value="0">
<label class="check"><input type="checkbox" name="is_public" value="1"${isPublicChecked ? ' checked' : ''}> <span>Show an anonymised version (title, description, type, stage) on the public board so others can upvote it.</span></label>
</fieldset>
<fieldset>
<legend>Contact details (optional)</legend>
<p class="privacy" id="privacy">${esc(c.privacyNote)}</p>
<div class="row">
<div><label for="contact_name">Name</label>
<input type="text" id="contact_name" name="contact_name" maxlength="${LIMITS.contactName}" autocomplete="name" value="${esc(v('contact_name'))}" aria-describedby="privacy"></div>
<div><label for="email">Email</label>
<input type="email" id="email" name="email" maxlength="${LIMITS.email}" autocomplete="email" value="${esc(v('email'))}" aria-describedby="privacy"></div>
<div><label for="company">Company</label>
<input type="text" id="company" name="company" maxlength="${LIMITS.company}" autocomplete="organization" value="${esc(v('company'))}" aria-describedby="privacy"></div>
<div><label for="role">Role</label>
<input type="text" id="role" name="role" maxlength="${LIMITS.role}" autocomplete="organization-title" value="${esc(v('role'))}" aria-describedby="privacy"></div>
</div>
<label class="check"><input type="checkbox" name="consent" value="1"${consentChecked ? ' checked' : ''}> <span>I agree that my contact details are stored and used only to reply to me about this question. Required if you leave an email.</span></label>
</fieldset>
<button class="btn" type="submit">Submit question</button>
</form>
</section>
<section class="card" id="board" aria-labelledby="board-h">
<h2 id="board-h">Public board</h2>
<p class="hint">Most upvoted first. Upvote the problems you have too.</p>
${board}
</section>
</div>
</main>
<footer><p>${esc(c.siteName)}. Contact details are never shown on this page.</p></footer>
</div>
</body>
</html>`;
}
