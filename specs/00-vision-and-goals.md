# 00 · Vision, Goals & Scope

**Status:** v0.2, product = option B (see 09 D-7) · **Date:** 2026-12-09 · **Source:** the talk "Run Your Product Team on AI Agents" (Aki, TAI Labs)

## 1. Problem

A product team spends much of its time on repetitive work: note-taking, turning feedback into tickets, spotting themes,
drafting PRDs, building first prototypes, writing release notes and pulling metrics. That work isn't where the team's judgment adds value.
The judgment that matters (*what* to build, prioritization, GTM and pricing) gets squeezed.

## 2. Vision

Map a product team one-to-one onto AI agents. Agents handle the repetitive loop
**user feedback → ticket → implementation → review → release notes**, and the human runs strategy.
The team is built and run with **Claude Code**: agents are Claude Code subagents, they coordinate through a
shared issue board (labels are the handoff), each runs on its own cloud schedule, and there's **no custom orchestrator**.

The team works on the owner's **AI-evaluation practice** (06-product-spec.md): an **Eval clinic** where AI teams describe their evaluation problems
(leads and market signal), **proof** (the open-source `evalkit` toolkit and case studies), and the **market** (map, competitors, skills benchmark, prospect pipeline).

## 3. Goals (this release)

| # | Goal | Measured by |
|---|---|---|
| G1 | A working 3-agent team (PM, Engineer, Reviewer/QA) that runs unattended on schedules | Seven consecutive days of scheduled runs with no manual restarts |
| G2 | Close the loop: clinic submissions and market research become shipped proof and qualified prospects | ≥ 5 tickets `released`, ≥ 10 prospects researched, the first conversations started |
| G3 | Keep humans on judgment only | Human time ≤ 1 h/week, spent on `blocked` items and merges |
| G4 | Make the setup reproducible and easy to extend | A new agent added in under 15 minutes using the README recipe |
| G5 | Stay safe and cheap | Zero secret leaks, zero direct pushes to `main`, cost per shipped ticket within the H4 target |

## 4. Success metrics (KPIs)

| KPI | Definition | Target |
|---|---|---|
| Lead time | Pulse request created → ticket `released` | Median ≤ 3 days |
| Autonomy rate | Released tickets with no human edits to code or ticket ÷ all released tickets | ≥ 60% |
| First-pass approval | Tickets approved on their first review ÷ reviewed tickets | 40–80% (100% means the reviewer is too lax) |
| Escaped defects | Bugs filed against released tickets within 7 days | ≤ 1 per 5 released |
| Human interventions | `blocked` items plus manual fixes per week | ≤ 5 |
| Cost | LLM spend ÷ released tickets | ≤ US$5 per ticket (H4) |

## 5. Scope

**In scope**
- Specs, charter (`AGENTS.md`), three agent definitions, slash commands and the board CLI.
- GitHub repo setup: labels, branch protection, CI and PR template.
- Cloud schedules for the three agents.
- The Pulse v0 app (baseline), its tests and its deployment.
- A seeded backlog of user requests so the team has work from day one.
- A metrics script and the weekly digest.

**Out of scope (non-goals)**
- A custom orchestrator, a dashboard app for the agents, or a multi-agent framework (LangGraph, ADK and the like).
- Agents making pricing, GTM or roadmap-strategy decisions.
- Researcher, Designer and Data-analyst agents. They're listed in the transcript, but the rule is "start with three; add only when clearly missing". They're candidates for phase 4.
- Hosted agent platforms (Grok Bot, Gemini Spark and others). They're mentioned in the talk as alternatives, but we choose Claude Code for control and model choice.
- Multi-repo or multi-product support.

## 6. Stakeholders

| Role | Who | Responsibility |
|---|---|---|
| Product owner / human lead | You (repo owner) | Validate the specs, answer `blocked` items, own strategy, decide merges if in `human-merge` mode |
| PM agent | Claude Code subagent | Triage, acceptance criteria, prioritization within the human's guidance, release notes |
| Engineer agent | Claude Code subagent | Implementation and tests |
| Reviewer/QA agent | Claude Code subagent | Verification, the quality gate, merges (in `auto-merge` mode) |
| Pulse users | Public | Submit and vote on requests |
