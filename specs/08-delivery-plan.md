# 08 · Delivery Plan, Validation & Definition of Done

## Phases

| Phase | Name | Deliverables | Exit criteria (gate) |
|---|---|---|---|
| **0** | Spec & validation | This `specs/` set, a new GitHub repo with the specs committed, and decisions D-1…D-7 answered | **You sign off** in `specs/README.md` |
| **1** | Bootstrap Pulse v0 | Root files, `app/**`, tests, `ci.yml`, `deploy.yml`, D1 created, deployed to `*.workers.dev` | FR-A01–A06 pass, coverage ≥ 80%, public URL live |
| **2** | Agent layer | `AGENTS.md`, `CLAUDE.md`, the 3 agents, 4 commands, settings, board-core and its tests, board CLI, setup-repo, templates, CODEOWNERS, path guard | Board unit tests green. **Dry run:** `/team-cycle` run manually 3× moves a seeded request to `released` with a human watching. |
| **3** | Go autonomous | 3 cloud scheduled tasks (or `agents.yml`), seed requests posted, runbook, metrics script (as the first agent-built ticket) | 48h unattended with no illegal moves and no stuck tickets |
| **4** | Evaluate | A 2-week run, then the H1–H7 evaluation report (published page), and a decision on adding the Researcher or Designer agent | Hypothesis table filled in with go or pivot calls |

## Validation activities per hypothesis

| Hyp. | Activity | When |
|---|---|---|
| H1, H6 | Track the autonomy rate and human time in the weekly digest | Phase 3–4 |
| H2 | Count exit-4 (stale) and exit-2 (illegal) events in the audit comments | Phase 3–4 |
| H3 | Human creates 5 `seeded-bug` tickets whose ACs are subtly violated by a pre-written patch | Phase 4, week 1 |
| H4 | Sum run costs from the run JSON or the usage dashboard | Weekly |
| H5 | Human blind-labels the 10 seeds plus 10 organic requests and we compare | End of phase 3 |
| H7 | Ticket vs. decline ratio | Phase 4 |

## Definition of Done (any ticket, any agent)

- All ACs are checked with evidence in the PR.
- `npm run lint && npm test` pass, coverage ≥ 80%, CI is green.
- The Reviewer has approved with a per-AC table, and the PR is merged.
- The PM has written a CHANGELOG entry, the Pulse request shows *Shipped*, and the issue is closed as `released`.

## Definition of Done (this project)

- Phases 0–3 gates passed.
- G1–G5 measured and reported.
- The README lets a newcomer reproduce the setup in under 30 minutes.

## Working agreement during development

- Spec-driven: every PR in Phases 1–2 references the requirement IDs it implements (`Implements: FR-B04, NFR-S03`).
- If an implementation needs to deviate from the spec, the spec is updated first, in the same PR, under a `specs:` commit, and the human approves.
- The human merges every PR in Phases 1–2. Agent auto-merge (D-3) starts only in Phase 3.
