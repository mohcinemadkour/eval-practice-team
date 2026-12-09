# Pulse Agent Team — Specification Set

**Status:** v0.2: product = option B (AI-evaluation practice); decisions accepted in 09 · **Date:** 2026-12-09
**Method:** specification-driven development. Nothing is implemented until this set is signed off, and every later PR cites requirement IDs.

## What we're building (one paragraph)

A product team made of three Claude Code agents (**PM**, **Engineer**, **Reviewer/QA**) that coordinate only through a GitHub Issues board
(status labels are the handoffs), each running on its own cloud schedule with no orchestrator. It builds and runs **Pulse**, a public
feature-request board whose users supply the team's backlog. The human keeps strategy, pricing, GTM and anything `blocked`.

## Reading order

| # | Document | Answers |
|---|---|---|
| 00 | [Vision, goals & scope](00-vision-and-goals.md) | Why, what success looks like, what's out |
| 01 | [Hypotheses, assumptions, risks, open questions](01-hypotheses-and-assumptions.md) | What we're testing and what we take for granted |
| 02 | [Requirements](02-requirements.md) | FR-T/B/P/E/R/S (team), FR-A (app), NFR-* with acceptance criteria |
| 03 | [Architecture](03-architecture.md) | Components, data flow, runtime, CI/CD, security, repo layout |
| 04 | [Agent specifications](04-agent-specs.md) | Each agent's mission, tools, procedure, limits |
| 05 | [Board protocol](05-board-protocol.md) | Ticket template, labels, state machine, CLI |
| 06 | [Product spec](06-product-spec.md) | Eval clinic (data model, API), proof, market |
| 07 | [File manifest](07-file-manifest.md) | **Every file to be developed**, its owner and phase |
| 08 | [Delivery plan](08-delivery-plan.md) | Phases, gates, validation, Definition of Done |
| 09 | [Decisions](09-decisions.md) | D-1…D-9 with recommendations, **need your sign-off** |
| 10 | [Appendix](10-appendix-drafts.md) | Superseded by the real files |
| 11 | [Operating model](11-operating-model.md) | Meetings, escalation, training loop, safety switches |

## Sign-off checklist (for you)

- [ ] 00: goals and KPIs targets are right
- [ ] 01: hypotheses worth testing, assumptions true, open questions answered
- [ ] 02: requirements complete, priorities right
- [ ] 03: architecture accepted
- [ ] 04 + 10: agent roles and prompts accepted
- [ ] 05: board protocol accepted
- [ ] 06: Pulse scope accepted (or replaced by your product)
- [ ] 07: file list accepted
- [ ] 09: D-1…D-9 decided
- [ ] Repo name/visibility chosen → push specs as the first commit

## Traceability

Requirement → file: `07-file-manifest.md` (Spec column). Requirement → test: the AC column in `02`.
Hypothesis → measurement: `01 §1` and `08`. Change process: `08 §Working agreement`.

## v0.2 changes (2026-12-09)
- Product = option B: the owner's AI-evaluation practice (06 rewritten; Pulse → Eval clinic).
- Team = 4 agents: Nova, Scout (new), Forge, Sentinel (role names in 04 map pm→nova, engineer→forge, reviewer→sentinel).
- New prospect pipeline (`pipeline:*` labels), outreach is human-only (D-10).
- Decisions D-1…D-12 accepted (09). Operating model added (11).
