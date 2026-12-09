# 07 · File Manifest — every file to be developed

> **v0.2:** the repo tree is the authoritative manifest. Changes from v0.1: `app/` is the Eval clinic (06 P1); new `toolkit/` (built by Forge from tickets), `practice/` (Scout), `seed/backlog.mjs`, `scripts/{clinic,path-guard}.mjs`, `team.config.json`, and agent files named `nova|scout|forge|sentinel`. Meeting notes and decisions are GitHub issues, not files.

**Owner:** who writes and maintains the file after bootstrap. *Human* = only humans change it (guarded by CODEOWNERS and the CI path guard).
*Bootstrap* = written once in Phase 1 by Claude Code under your supervision, then maintained by the agents where noted.
**Phase:** see `08-delivery-plan.md`.

## Root

| Path | Purpose | Spec | Owner | Phase |
|---|---|---|---|---|
| `README.md` | What this is, quick start, how to run each agent, how to add an agent, links to specs | 00, 04 | Human | 1 |
| `AGENTS.md` | Team charter: product, roles, board protocol, hard rules (draft in appendix A) | 04, 05 | Human | 1 |
| `CLAUDE.md` | `@AGENTS.md` plus the team-lead role for interactive sessions (draft in appendix B) | 04 | Human | 1 |
| `CHANGELOG.md` | User-facing release notes | FR-P06 | PM agent | 1 (empty) |
| `package.json` | Scripts: `dev`, `test`, `lint`, `deploy`, `board`, `seed`, `metrics`. Dev deps only. | 03 §6 | Bootstrap → Engineer | 1 |
| `package-lock.json` | Locked deps | — | Engineer | 1 |
| `.gitignore` | `node_modules`, `.wrangler`, `runs/`, `.dev.vars` | — | Human | 1 |
| `.prettierrc` | Formatting | — | Human | 1 |
| `.dev.vars.example` | `PULSE_ADMIN_TOKEN=change-me` for local dev | NFR-S01 | Human | 1 |

## Claude Code agent layer (`.claude/`) — human-owned

| Path | Purpose | Spec | Phase |
|---|---|---|---|
| `.claude/agents/pm.md` | PM subagent: frontmatter (tools, model) and prompt | 04 §1, appendix C | 2 |
| `.claude/agents/engineer.md` | Engineer subagent | 04 §2, appendix D | 2 |
| `.claude/agents/reviewer.md` | Reviewer/QA subagent | 04 §3, appendix E | 2 |
| `.claude/commands/pm-run.md` | `/pm-run` → delegates to the pm subagent, sets the role | 04 §6 | 2 |
| `.claude/commands/eng-run.md` | `/eng-run` | 04 §6 | 2 |
| `.claude/commands/qa-run.md` | `/qa-run` | 04 §6 | 2 |
| `.claude/commands/team-cycle.md` | `/team-cycle`: pm → eng → qa, then board list | 04 §6 | 2 |
| `.claude/settings.json` | Shared permission allow and deny lists (deny `Edit(.github/**)`, `Edit(.claude/**)`, `Edit(AGENTS.md)`, `Edit(specs/**)`, `Bash(git push origin main*)`) | NFR-S02 | 2 |

## Board & ops scripts (`scripts/`)

| Path | Purpose | Spec | Owner | Phase |
|---|---|---|---|---|
| `scripts/board-core.mjs` | Pure logic: transition matrix, role check, WIP check, template validator, owner derivation, `next` selection | 05 §3–5 | Human-reviewed bootstrap | 2 |
| `scripts/board.mjs` | CLI wrapper: `gh` calls, audit comments, exit codes | 05 §4 | same | 2 |
| `scripts/setup-repo.sh` | One-time setup: labels, branch protection, secrets prompts, Project board | 05 §2, 03 §7 | Human | 2 |
| `scripts/run-agent.sh` | Headless runner for option B or local runs | 04 §7 | Human | 2 |
| `scripts/seed-requests.mjs` | Posts the 10 seed requests to a Pulse URL | 06 §6 | Human | 2 |
| `scripts/metrics.mjs` | KPIs (lead time, autonomy rate, first-pass approval, cost) from the GitHub API and run logs | 00 §4, NFR-O02 | Engineer (via ticket) | 3 |

## Pulse app (`app/`) — bootstrap v0, then agent-owned

| Path | Purpose | Spec | Phase |
|---|---|---|---|
| `app/wrangler.toml` | Worker name, D1 binding `DB`, compatibility date | 03 §6 | 1 |
| `app/migrations/0001_init.sql` | `requests` table | 06 §2 | 1 |
| `app/src/index.js` | Worker `fetch` entry, error boundary, security headers | 06 §3 | 1 |
| `app/src/router.js` | Minimal method and path router | 06 §3 | 1 |
| `app/src/db.js` | D1 queries (list, get, create, vote, updateStatus) | 06 §2 | 1 |
| `app/src/validate.js` | Input validation → `{errors}` | FR-A02 | 1 |
| `app/src/render.js` | HTML page with escaping and status badges | 06 §4, FR-A06 | 1 |
| `app/src/ratelimit.js` | In-memory per-IP limiter | FR-A06 | 1 |
| `app/src/auth.js` | Constant-time bearer check | FR-A04 | 1 |

## Tests (`test/`)

| Path | Purpose | Phase |
|---|---|---|
| `vitest.config.js` | Workers pool, D1 migrations applied in tests, coverage thresholds | 1 |
| `test/app.api.test.js` | API behaviour (06 §5) | 1 |
| `test/app.render.test.js` | Rendering and XSS | 1 |
| `test/board-core.test.mjs` | Every cell of the transition matrix, WIP limits, template validation, `next` ordering (`node:test`) | 2 |

## GitHub (`.github/`) — human-owned

| Path | Purpose | Spec | Phase |
|---|---|---|---|
| `.github/workflows/ci.yml` | Lint, test, coverage, path guard, board-core tests | 03 §7 | 1 (guard in 2) |
| `.github/workflows/deploy.yml` | D1 migrate plus `wrangler deploy` on main | 03 §7 | 1 |
| `.github/workflows/agents.yml` | Only for runtime option B: three cron jobs → `run-agent.sh`, `concurrency: agents` | 03 §5 | 3 (if B) |
| `.github/ISSUE_TEMPLATE/ticket.md` | Ticket template (05 §1) | 05 | 2 |
| `.github/pull_request_template.md` | `Closes #`, AC evidence checklist, risks | FR-E04 | 2 |
| `.github/CODEOWNERS` | The human owns `.github/`, `.claude/`, `AGENTS.md`, `specs/`, `scripts/board*` | NFR-S03 | 2 |

## Docs

| Path | Purpose | Phase |
|---|---|---|
| `docs/runbook.md` | How to pause (kill switch), roll back (`wrangler rollback`), rotate tokens, read run logs, the scheduled task config (option A) | 3 |
| `specs/*` | This spec set: the source of truth, changed only by the human | 0 |

**Totals:** about 45 files. About 20 are human-owned config and prompts, about 15 are the bootstrap app and tests, and the rest are scripts and docs.

## Non-file configuration (done by setup, not committed)

| Item | Where | Phase |
|---|---|---|
| GitHub repo, branch protection, labels, Project v2 view | GitHub (`setup-repo.sh`) | 2 |
| Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `PULSE_ADMIN_TOKEN` (and `ANTHROPIC_API_KEY` if option B) | GitHub secrets / Claude environment credentials | 1–2 |
| Cloudflare D1 database `pulse` | Cloudflare | 1 |
| 3 Claude Code cloud scheduled tasks (option A) | Claude Code | 3 |
