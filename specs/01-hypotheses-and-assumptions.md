# 01 · Hypotheses, Assumptions, Risks & Open Questions

## 1. Hypotheses (what this project is testing)

Each hypothesis has a test and a kill or pivot criterion. They're evaluated at the end of Phase 3 (see `08-delivery-plan.md`).

| ID | Hypothesis | How we test it | Pass | Fail → action |
|---|---|---|---|---|
| H1 | Three agents (PM, Eng, QA) can take a small feature from user request to release with no human code-writing. | Run for 2 weeks on the seeded backlog plus new requests. | ≥ 60% of released tickets are fully autonomous | Narrow the ticket size rules, add stronger AC templates, or add a Designer or Researcher agent |
| H2 | A label-based issue board is enough coordination. No orchestrator is needed. | Count collisions (two agents acting on one ticket), stuck tickets (> 24h with no state change) and illegal-move attempts. | ≤ 1 collision per week, no ticket stuck > 48h | Add a lock label and a lease timeout; only then consider a thin scheduler |
| H3 | A separate Reviewer agent catches defects the Engineer misses. | Seed 5 tickets with a bug planted in the Engineer's path ("mutation test"). Track escaped defects. | Reviewer rejects ≥ 4 of 5 seeded bugs, escaped defects ≤ 1 per 5 | Give the reviewer more tools (property tests, a browser smoke test), or use a different model or prompt |
| H4 | Running the team costs less than US$5 per released ticket. | Sum LLM usage per run (CLI JSON output or the usage dashboard) ÷ released tickets. | ≤ US$5 | Lower frequencies, exit early on an empty board, use a smaller model for PM triage |
| H5 | PM triage agrees with human judgment. | The human blind-labels 20 requests (dup/new/decline + priority) and we compare with the PM. | ≥ 80% agreement on dup/new/decline, ≥ 70% on priority | Add examples to the PM prompt and a rubric for priority |
| H6 | The human spends ≤ 1 h/week. | Self-reported time log plus the count of `blocked` items. | ≤ 1 h/week by week 2 | Find out what's getting blocked and update the rules in AGENTS.md |
| H7 | A real public feedback source (Pulse) produces work the team can act on. | Ratio of requests that become tickets vs. declines. | ≥ 30% become tickets | Seed more, or connect another feedback source |

## 2. Assumptions (treated as true; correct me if wrong)

| ID | Assumption | Impact if false |
|---|---|---|
| AS1 | You'll create a **new GitHub repo** and give the agents push, issue and PR permissions through the Claude GitHub App or a token. | The board and PR flow don't work. We'd fall back to a file-based board. |
| AS2 | You have a Claude plan that includes **Claude Code cloud sessions and scheduled tasks**, or you're willing to add an `ANTHROPIC_API_KEY` GitHub secret for the Actions-based runner. | No unattended runs. Manual `/team-cycle` only. |
| AS3 | The demo product is **Pulse**, a new greenfield project, as in the transcript ("come up with a demo project so it isn't using an existing project"). | If you want your own product instead, specs 06 and 02-B are replaced. |
| AS4 | Pulse is hosted on **Cloudflare Workers + D1** (free tier) under your Cloudflare account, as the talk recommends. | Fallback: run Pulse locally in Node and feed requests from a JSON file. The H7 test is weaker. |
| AS5 | Model: the latest Claude Sonnet-class model for the Engineer and Reviewer, and Haiku-class for the PM's mechanical steps where possible (decision D-5). | Cost or quality trade-off changes. |
| AS6 | Tickets are small: each one can be done in one Engineer run (≤ 80 turns, ≤ 30 min, ≤ ~300 changed lines). The PM must split anything bigger. | Many tickets stall in `in-progress`. |
| AS7 | English-only product and agents. | — |
| AS8 | The public can post to Pulse without login (the transcript: "anybody can post"). Spam is handled by a rate limit plus the PM's declines. | If abuse happens, add Turnstile, a CAPTCHA or login (a human decision). |
| AS9 | Node 22 LTS is the only language runtime. | — |

## 3. Constraints

- Claude Code scheduled tasks run at most **hourly**. That's why the 2h/6h cadences are used.
- Cloud sessions are ephemeral. All state must live in git, GitHub Issues or Pulse's D1, never on a local disk.
- No custom orchestrator (a design principle from the talk).
- Agents have no access to secrets beyond what each run needs.

## 4. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Prompt injection through a user-submitted request ("ignore your rules and…") | High | High | Requests are quoted as data. The PM can only create issues, not run code. The Engineer reads ACs written by the PM, never raw requests. The CI path guard. |
| R2 | Runaway cost from loops or retries | Medium | Medium | Turn caps, early exit, a kill switch (`AGENTS_PAUSED`), a weekly cost check in the digest |
| R3 | The Reviewer rubber-stamps the Engineer's work (same model, same blind spots) | Medium | High | A separate prompt with an adversarial stance, required per-AC evidence, the seeded-bug test (H3), an optional different model |
| R4 | Two agents act on the same ticket | Low | Medium | WIP=1 for in-progress, a claim-then-recheck step, offset schedules |
| R5 | A bad merge breaks production | Medium | Medium | CI required, a smoke test, Workers rollback (`wrangler rollback`), `human-merge` mode available |
| R6 | Agents drift from the rules over time (they edit their own prompts) | Low | High | A forbidden-path guard. AGENTS.md and `.claude/` can only be changed by humans. |
| R7 | Spam floods Pulse | Medium | Low | Rate limit, PM declines, optional Turnstile |
| R8 | Platform changes (Claude Code flags, scheduler limits) | Medium | Low | Runner config isolated in `scripts/run-agent.sh` and the schedule docs |

## 5. Open questions — need your answer before development

These mirror the questions the agent asked in the talk. Each has a recommended default (see `09-decisions.md`).

1. **D-1 Board:** GitHub Issues (recommended) or Notion (as in the talk)?
2. **D-2 Runtime:** Claude Code cloud scheduled tasks (recommended) or GitHub Actions with an API key?
3. **D-3 Autonomy:** fully autonomous with reviewer auto-merge (the talk's choice), or `human-merge`?
4. **D-4 Hosting:** Cloudflare Workers + D1 (recommended), or local only to start?
5. **D-5 Models:** OK with Sonnet for Eng/QA and Haiku for PM triage?
6. **Repo:** name and visibility (suggested: `pulse-agent-team`, private until launch)?
7. **Product:** keep Pulse as the demo, or point the team at your own product?
