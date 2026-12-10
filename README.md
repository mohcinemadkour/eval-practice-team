# Eval Practice Team

An AI product team (four Claude Code agents) that runs an **AI-evaluation practice** with you:
it finds teams that need their AI systems evaluated, builds public proof of your skill, and keeps you benchmarked against the market.

### Watch: meet the team (6 min, with narration)
[![Meet the agent team: click to play the video](docs/media/agent-team-explainer-poster.jpg)](docs/media/agent-team-explainer.mp4)

Who the agents are, how meetings and escalations work, and how to train them. GitHub can't preview video files in the repo:
click the picture or **View raw** to download the MP4 (16 MB), then play it on your computer.

| Agent | Role | Runs |
|---|---|---|
| **Nova** | Chief of staff: triage, tickets, priorities, release notes, meeting briefs | every 6h |
| **Scout** | Researcher: market map, competitors, skills benchmark, prospects, outreach **drafts** | daily |
| **Forge** | Engineer: Eval clinic (`app/`) and the `evalkit` toolkit (`toolkit/`) | every 2h |
| **Sentinel** | Reviewer: verifies every criterion and fact-checks every claim | every 2h (+1h) |
| **You** | Strategy, pricing, clients, merges, and everything sent to a real person | about 2–3 h/week |

- How it works: [`AGENTS.md`](AGENTS.md) (team charter) · [`specs/`](specs/README.md) (source of truth) · [`specs/11-operating-model.md`](specs/11-operating-model.md) (meetings, escalation, training)
- Set up and run it: [`docs/runbook.md`](docs/runbook.md)
- Commands in Claude Code: `/standup` `/weekly-review` `/all-hands "…"` `/meeting-prep` `/team-cycle` `/nova-run` `/scout-run` `/forge-run` `/sentinel-run`

```bash
npm install
npm test            # clinic tests (Workers runtime + D1, offline)
npm run test:board  # board rules, permissions, path guard
npm run dev         # clinic at http://localhost:8787
```
