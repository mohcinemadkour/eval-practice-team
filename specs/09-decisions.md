# 09 · Decision Log

Strategic and architectural decisions. Operational decisions made in meetings are GitHub issues labelled `type:decision`.

| ID | Decision | Choice | Why | Status |
|---|---|---|---|---|
| D-1 | Board backend | **GitHub Issues + labels**, through `scripts/board.mjs` (a `local` backend exists for dry runs and tests) | Next to the code and PRs; `gh` works everywhere; labels are the handoff | ACCEPTED 2026-12-09 |
| D-2 | Agent runtime | **Claude Code cloud scheduled tasks**; fallback: `scripts/run-agent.sh` from GitHub Actions or cron | No API key to manage; runs can be inspected | ACCEPTED 2026-12-09 |
| D-3 | Autonomy | **`human-merge`** to start (Sentinel verifies and labels, the owner merges); switch `team.config.json` to `auto-merge` after the H3 seeded-bug test passes | Safety first, full autonomy once it's earned | ACCEPTED 2026-12-09 |
| D-4 | Clinic hosting | **Cloudflare Workers + D1** (free tier); deploys are gated by the repo variable `CLINIC_DEPLOY_ENABLED` | A public URL for real leads, and instant rollback | ACCEPTED, needs the owner's Cloudflare account |
| D-5 | Models | **Sonnet-class for all four** (`model: sonnet`); revisit with H1/H3/H4 data | Cost and quality balance | ACCEPTED 2026-12-09 |
| D-6 | Team size | **4 agents**: Nova (PM / chief of staff), Scout (researcher, new), Forge (engineer), Sentinel (reviewer / fact-checker) | Market work is half the product, so a researcher is clearly missing from the original three | ACCEPTED 2026-12-09 |
| D-7 | Product | **Option B: the owner's AI-evaluation practice** (clinic, proof, market); Pulse becomes the Eval clinic | The team should serve the owner's real goal, not a demo | ACCEPTED 2026-12-09 |
| D-8 | Orchestration | Schedules + labels, no orchestrator | Principle from the talk; tested by H2 | ACCEPTED |
| D-9 | Stack | JS (ESM) with no build step for the clinic and scripts; Python for `evalkit` | Workers run ESM natively; Python is the lingua franca of evaluation | ACCEPTED |
| D-10 | Outreach | Agents **draft only**; the board CLI makes `draft-ready → sent` human-only | Nothing reaches a real person without the owner | ACCEPTED 2026-12-09 |
| D-11 | Meetings | Mon and Thu 11:00 Africa/El_Aaiun: Monday is a 20-min stand-up, Thursday is stand-up plus weekly review (45 min); monthly strategy on the first Monday | See 11-operating-model.md | ACCEPTED 2026-12-09 (set by the owner) |
| D-12 | Approvals on GitHub | Sentinel posts a review **comment** with a per-criterion table; branch protection requires CI, not an approval | GitHub blocks self-approval when all agents share one account | ACCEPTED |
| D-13 | GitHub access | Agents reach GitHub only via `board.mjs` (issues + `pr` subcommands) over the REST API; no direct `gh issue`/`gh pr` | Claude Code cloud sessions cannot use GitHub GraphQL; one choke point also keeps the role guard on every write | ACCEPTED 2026-12-09 |
| D-14 | Clinic URL | The Eval clinic runs at https://eval-clinic.mohcine-madkour.workers.dev (Cloudflare Workers + D1, deployed by `deploy-clinic` on pushes to `app/`) | Owner set up Cloudflare on 2026-12-10; Nova triages submissions from it | ACCEPTED 2026-12-10 |
| D-15 | Owner profile and clinic copy | `practice/profile.md` filled in and clinic page copy confirmed (name, bio, booking link); ticket #11 | Owner answered the profile questionnaire on 2026-12-10; Scout and Nova need it for targeting and outreach drafts | ACCEPTED 2026-12-10 (set by the owner) |
