# 06 · Product Specification: Your AI-Evaluation Practice (decision D-7 = option B)

The team works on **your AI-evaluation practice**: finding teams that need their AI systems evaluated, proving you can do it, and
keeping you benchmarked against the market. It has three product lines, each with its own deliverables.

| Line | What it is | Built or run by | Where it lives |
|---|---|---|---|
| **P1 Eval clinic** | A public page where AI teams describe their evaluation problem and upvote others' (Pulse, reworked). Each submission is a lead *and* market signal. | Forge builds, Sentinel verifies | `app/` (Cloudflare Worker + D1) |
| **P2 Proof** | An open-source eval toolkit (`evalkit`) plus case-study write-ups | Forge builds, Sentinel verifies | `toolkit/`, `practice/case-studies/` |
| **P3 Market** | Market map, competitor and rate scan, monthly skills benchmark, prospect pipeline | Scout researches, Sentinel fact-checks | `practice/`, GitHub Issues (`type:prospect`) |

Your profile, the source the agents use to benchmark and position you, lives in `practice/profile.md`. You own it.

## P1 · Eval clinic (v0 baseline, built in Phase 1)

### User stories
- US1: As an AI team lead, I read what the clinic offers and submit my evaluation problem in under 2 minutes.
- US2: I can choose to post an anonymised version publicly. Others can upvote it ("we have this problem too").
- US3: I can leave contact details, with explicit consent, to get a reply. They are never shown publicly.
- US4: As the practice (Nova or the human), I list new submissions *with* contact details through an admin API, and set their status.

### Data model (D1, `app/migrations/0001_init.sql`)
```sql
CREATE TABLE requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  system_type TEXT NOT NULL DEFAULT 'other' CHECK (system_type IN ('rag','agent','chatbot','classifier','extraction','other')),
  stage       TEXT NOT NULL DEFAULT 'prototype' CHECK (stage IN ('idea','prototype','production')),
  is_public   INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0,1)),
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','triaged','planned','answered','declined')),
  status_note TEXT NOT NULL DEFAULT '',
  votes       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE leads (
  request_id   INTEGER PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL DEFAULT '' CHECK (length(contact_name) <= 120),
  email        TEXT NOT NULL CHECK (length(email) <= 254),
  company      TEXT NOT NULL DEFAULT '' CHECK (length(company) <= 120),
  role         TEXT NOT NULL DEFAULT '' CHECK (length(role) <= 120),
  consent_at   TEXT NOT NULL
);
CREATE TABLE votes (request_id INTEGER NOT NULL, voter TEXT NOT NULL, PRIMARY KEY (request_id, voter));
CREATE INDEX idx_requests_status ON requests(status);
```

### HTTP API
| Method & path | Auth | Behaviour |
|---|---|---|
| `GET /` | — | HTML page: offer (from `app/src/content.js`), submit form, and the public board (public requests, most votes first). Works without JS. |
| `GET /api/requests` | — | Public requests only (`is_public=1`), **never** with lead fields. Optional `?status=`. Sorted by votes desc, then newest. |
| `GET /api/requests/:id` | — | One public request, or 404 (private requests return 404 too) |
| `POST /api/requests` | — | JSON or form: `title, description?, system_type?, stage?, is_public?, contact_name?, email?, company?, role?, consent?`. If `email` is present, `consent` must be true (400 otherwise). Email format is validated. Responds `201 {id, ...public fields}`. |
| `POST /api/requests/:id/vote` | — | One vote per voter (voter = SHA-256 of IP plus a salt from env `VOTE_SALT`, never the raw IP). A repeat vote returns 200 with the unchanged count. |
| `GET /api/admin/requests` | Bearer `ADMIN_TOKEN` | All requests including private ones, with `lead` objects. `?status=` filter. |
| `PATCH /api/admin/requests/:id` | Bearer `ADMIN_TOKEN` | `{status, status_note?}` → 200, 400 or 404 |
| `GET /healthz` | — | `ok` |

Rules: JSON errors are `{errors:[{field,message}]}`. Rate limit: 5 POSTs per minute per voter hash, then 429. Every user string is HTML-escaped.
The admin token is compared in constant time, and a missing or invalid token returns 401. Security headers on all responses: CSP `default-src 'self'; style-src 'self' 'unsafe-inline'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
A privacy note next to the form says what's stored, why, and that contact details are only used to reply.

### Content (`app/src/content.js`, owned by you)
The headline, the offer text, who you are, and the "book a call" URL are plain config. The v0 wording is marked `TODO(owner)` and is shown with neutral placeholder copy until you replace it.

### Tests (must pass before the agents take over)
API: create, validation boundaries, the consent rule, public/private separation (no lead field leaks on any public route), votes (deduplication), 401, 404, 429, and admin filtering. Render: XSS escaping, empty state. Coverage ≥ 80%.

## P2 · Proof (built by the agents from tickets)
- `toolkit/`: a Python package `evalkit` (pytest + ruff), seeded as tickets: trace loader (JSONL) → stratified sampler for error review →
  failure-mode taxonomy report → LLM-as-judge harness with agreement metrics against human labels (Cohen's κ) → CLI.
- `practice/case-studies/`: one write-up per engagement or demo, using `practice/case-studies/TEMPLATE.md`. **Real client results are never invented.** A case study needs your input (it gets `blocked` until you provide it).

## P3 · Market (run by Scout)
| Deliverable | File / place | Cadence | Rule |
|---|---|---|---|
| Market map: segments that need AI evaluation, buying signals, where they gather | `practice/market-map.md` | Weekly update | Every claim has a source link and an access date |
| Competitors and rates | `practice/competitors.md` | Monthly | Public sources only, with "about" ranges |
| Skills benchmark: what the market asks for vs. `profile.md` | `practice/benchmark.md` | Monthly | Gaps get ranked, and the top 3 become suggestions for you |
| Prospect pipeline | Issues with `type:prospect`, one per organisation | Daily | Public professional information only. No scraping against a site's terms. No automated contact. |
| Outreach drafts | In the prospect issue, as a comment titled `Draft` | On request | **You send. Agents never send.** |
