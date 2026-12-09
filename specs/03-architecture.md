# 03 · Architecture

## 1. Principles

1. **One agent per human role.** Start with three and add one only when a gap is clearly missing.
2. **The board is the protocol.** Agents share state only through GitHub Issues, labels, PRs and git. No agent invokes another.
3. **No orchestrator.** Time-based schedules plus status labels produce the pipeline. Each run is stateless.
4. **Least privilege per role.** Each agent has its own tool allow-list, and the CLI enforces who can make each board move.
5. **The human keeps judgment.** Strategy, pricing, GTM and anything `blocked` go to the human.
6. **Small, reversible steps.** One ticket per run, PRs not direct pushes, rollback-able deploys.

## 2. System context

```mermaid
flowchart LR
  U[Public users] -->|post / vote| P[Pulse app<br/>Cloudflare Worker + D1]
  H[Human lead] -->|answers blocked, sets strategy,<br/>optional merges| GH
  subgraph GH[GitHub repo]
    I[(Issues + status labels<br/>= the board)]
    PR[(Pull requests)]
    CI[Actions CI<br/>tests · coverage · path guard · deploy]
  end
  subgraph CC[Claude Code cloud scheduled tasks]
    PM[PM agent<br/>every 6h]
    EN[Engineer agent<br/>every 2h]
    QA[Reviewer/QA agent<br/>every 2h, +1h offset]
  end
  PM -->|GET new requests<br/>PATCH status| P
  PM -->|create / groom / release tickets| I
  EN -->|claim ticket| I
  EN -->|branch + PR| PR
  QA -->|review, approve / request changes,<br/>merge| PR
  QA -->|done / changes-requested| I
  PR --> CI
  CI -->|on merge to main| P
```

## 3. Components

| Component | Tech | Responsibility | Spec |
|---|---|---|---|
| Team charter | `AGENTS.md` | Shared rules every agent reads first | `10-appendix-drafts.md §A` |
| Agent definitions | `.claude/agents/*.md` (Claude Code subagents) | Role prompt, tools, model | `04-agent-specs.md` |
| Entry commands | `.claude/commands/*.md` | `/pm-run`, `/eng-run`, `/qa-run`, `/team-cycle` (each delegates to one subagent) | `04 §6` |
| Board CLI | `scripts/board.mjs` (Node, wraps `gh` CLI) | Transition matrix, WIP limits, audit comments, ticket templates | `05-board-protocol.md` |
| Repo bootstrap | `scripts/setup-repo.sh` | Creates labels and branch protection, uploads secrets (run once by the human) | `07 §` |
| Runner | `scripts/run-agent.sh <role>` | Headless `claude -p` invocation with role caps (used by GitHub Actions or locally) | `04 §7` |
| Schedules | Claude Code cloud scheduled tasks (D-2) *or* `.github/workflows/agents.yml` | Fire each role on its cadence | §5 |
| Pulse app | Cloudflare Worker (ESM, no framework) + D1 (SQLite) | Public board, JSON API, admin status API | `06-pulse-app-spec.md` |
| CI | `.github/workflows/ci.yml` | Lint, tests, coverage ≥ 80%, path guard, deploy on `main` | §7 |
| Metrics | `scripts/metrics.mjs` | KPIs from the GitHub API | `00 §4` |

## 4. End-to-end data flow (happy path)

```mermaid
sequenceDiagram
  autonumber
  participant User
  participant Pulse
  participant PM
  participant Board as GitHub Issues
  participant Eng as Engineer
  participant QA as Reviewer
  participant CI
  User->>Pulse: POST /api/requests "Search requests"
  PM->>Pulse: GET /api/requests?status=new  (every 6h)
  PM->>Board: new issue (status:backlog, AC, Request-ID: 12)
  PM->>Board: move → status:ready ; PATCH Pulse #12 planned
  Eng->>Board: pick highest ready → status:in-progress (every 2h)
  Eng->>Eng: branch, code, tests, npm test ✓
  Eng->>CI: open PR "Closes #N"
  Eng->>Board: → status:in-review
  CI-->>QA: checks green
  QA->>QA: verify each AC, smoke test (every 2h, +1h)
  alt passes
    QA->>CI: approve + squash-merge
    CI->>Pulse: deploy
    QA->>Board: → status:done
    PM->>Board: CHANGELOG entry, → status:released ; PATCH Pulse #12 shipped
  else fails
    QA->>Board: → status:changes-requested (+ review comments)
    Note over Eng: next run picks changes-requested first
  end
```

Worst-case latency for one round is about 6h (PM) + 2h (Eng) + 1h (QA) + 6h (PM release) ≈ **15h**. That fits the ≤ 3-day median lead-time target with room for one rework round.

## 5. Runtime options (decision D-2)

| | **Option A — Claude Code cloud scheduled tasks (recommended)** | Option B — GitHub Actions cron |
|---|---|---|
| How | Three scheduled tasks, each creating a fresh cloud session on the repo with the prompt `/pm-run` (etc.) | `.github/workflows/agents.yml` with three cron jobs → `scripts/run-agent.sh <role>` |
| Auth | Your Claude subscription. GitHub access through the Claude GitHub App. | `ANTHROPIC_API_KEY` secret. `GITHUB_TOKEN` / PAT for gh. |
| Min cadence | Hourly | 5 min |
| Pulse admin token | Environment network secret for the Pulse host | GitHub secret `PULSE_ADMIN_TOKEN` |
| Pros | Matches the talk, no API key to manage, sessions are inspectable in the app | Everything in git, cost via API billing |
| Cons | Schedule config lives outside the repo (documented in `docs/runbook.md`) | Key management, Actions minutes |

Both use the same agents, commands and board CLI. Only the trigger differs. The runner script is kept for B and for local runs.

## 6. Technology choices & dependencies

| Area | Choice | Why |
|---|---|---|
| Agent runtime | Claude Code (subagents + headless `-p`) | Full control, model choice, can build its own tooling (talk §Q&A) |
| Board | GitHub Issues + labels via `gh` | Same place as the code and PRs, no extra service, mobile-friendly, labels as handoff (talk) |
| Language | Node 22, ESM, JavaScript + JSDoc types | One runtime for the app and scripts. No build step. |
| App hosting | Cloudflare Workers + D1 | Recommended in the talk, free tier, public URL, instant rollback |
| Tests | `vitest` + `@cloudflare/vitest-pool-workers` for the Worker. `node:test` for scripts. | Tests run against the real Workers runtime and D1 locally, offline |
| Dev deps (only) | `wrangler`, `vitest`, `@cloudflare/vitest-pool-workers`, `@vitest/coverage-istanbul` | No runtime dependencies in the Worker |
| CI | GitHub Actions | Native to the repo |

## 7. CI/CD

- `ci.yml` runs on every PR and on push to `main`:
  1. `npm ci`
  2. `npm run lint` (`node --check` on all files plus a Prettier check)
  3. `npm test -- --coverage` (fails below 80%)
  4. **Path guard:** if the PR author is the agent identity, or the branch matches `agent/*`, and the diff touches `.github/**`, `.claude/**`, `AGENTS.md` or `specs/**`, the job fails.
  5. Board CLI unit tests.
- `deploy.yml` runs on push to `main` with green CI: `wrangler d1 migrations apply` then `wrangler deploy`. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Branch protection on `main`: PR required, `ci` required, linear history, no force-push.

## 8. Security model

| Threat | Control |
|---|---|
| Prompt injection from Pulse content | Requests are wrapped in `<untrusted_user_request>` tags. The PM prompt says the content is data. The PM's tools can't edit code. The Engineer works from PM-written ACs only. |
| An agent escalating its own permissions | The path guard plus the per-agent `tools:` allow-list. `.claude/` and `AGENTS.md` are human-owned (CODEOWNERS). |
| Secret leakage | No secrets in the repo. The admin token is injected by the environment or secrets. Agents never print env vars (rule in AGENTS.md). |
| Destructive actions | Agents can't delete issues, branches (other than their own merged branch), D1 data or deployments. Rollback is a human action. |
| Pulse abuse | Input validation, output escaping, a per-IP rate limit, an admin token for status changes |

## 9. Repository layout (target)

```
pulse-agent-team/
├── AGENTS.md                  # team charter (human-owned)
├── CLAUDE.md                  # @AGENTS.md + team-lead role
├── README.md
├── CHANGELOG.md               # written by PM on release
├── .claude/
│   ├── agents/{pm,engineer,reviewer}.md
│   ├── commands/{pm-run,eng-run,qa-run,team-cycle}.md
│   └── settings.json          # shared permission allow-lists
├── .github/
│   ├── workflows/{ci,deploy,agents}.yml   # agents.yml only for runtime option B
│   ├── ISSUE_TEMPLATE/ticket.md
│   ├── pull_request_template.md
│   └── CODEOWNERS
├── scripts/{board.mjs,setup-repo.sh,run-agent.sh,metrics.mjs,seed-requests.mjs}
├── app/
│   ├── src/{index.js,router.js,db.js,validate.js,render.js,ratelimit.js}
│   ├── migrations/0001_init.sql
│   └── wrangler.toml
├── test/{app.*.test.js,board.test.mjs}
├── docs/runbook.md
├── specs/                     # this spec set (human-owned)
└── package.json
```

The full list of files with their specs and phases is in `07-file-manifest.md`.
