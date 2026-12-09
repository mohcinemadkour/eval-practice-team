# 09 · Decision Log (ADR-lite)

Status values: **PROPOSED** (needs your sign-off) · ACCEPTED · REJECTED.

| ID | Decision | Options considered | Recommendation & rationale | Status |
|---|---|---|---|---|
| D-1 | Board backend | (a) **GitHub Issues + labels**, (b) Notion database (as in the talk), (c) Markdown files in the repo | **(a)**: the board lives next to the PRs, `gh` is available in every runtime, there's no extra connector or credential, it works on mobile, and the labels give us the handoff. (b) needs a Notion connector in every scheduled session. (c) causes merge conflicts between agents. | PROPOSED |
| D-2 | Agent runtime | (a) **Claude Code cloud scheduled tasks**, (b) GitHub Actions cron with an API key, (c) a local machine with cron | **(a)**: matches the talk, no API key to manage, runs are inspectable. (b) is kept as a documented fallback using the same runner script. (c) isn't always-on. | PROPOSED |
| D-3 | Autonomy level | (a) `auto-merge`: the Reviewer merges, (b) `human-merge`: the Reviewer approves and the human merges, (c) the human reviews everything | **(b) for the first week of Phase 3, then (a)** once H3's seeded-bug test passes. The talk chose full autonomy. Safety comes from CI, branch protection and rollback. | PROPOSED |
| D-4 | Pulse hosting | (a) **Cloudflare Workers + D1**, (b) local Node with a JSON file, (c) Vercel or Render | **(a)**: recommended in the talk, free, a public URL for real feedback (H7), instant rollback. Needs your Cloudflare account. | PROPOSED |
| D-5 | Models | Sonnet for all · Opus for Eng/QA · Haiku for the PM | **Sonnet-class for all three to start** (the latest model available to you). Revisit with H1, H3 and H4 data. Optionally use a different model for the Reviewer to reduce shared blind spots. | PROPOSED |
| D-6 | Team size | 3 agents vs. the 5–6 role map from the talk (+ Researcher, Designer) | **3**: "start with three, add only when clearly missing". The candidates are in 04 §5. | PROPOSED |
| D-7 | Demo product | **Pulse** (new) vs. your existing product | **Pulse**: greenfield, small, and self-feeding (its users generate the backlog). | PROPOSED |
| D-8 | Orchestration | Custom orchestrator vs. **schedules + labels** | **Schedules + labels**: a core principle of the talk, and H2 tests it. | PROPOSED |
| D-9 | Language & stack | TypeScript + build vs. **JS (ESM) + JSDoc, no build** | **JS, no build**: fewer moving parts for the agents, and Workers run ESM natively. | PROPOSED |
