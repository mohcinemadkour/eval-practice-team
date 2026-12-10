# Eval Practice Team

An AI product team (four Claude Code agents) that runs an **AI-evaluation practice** with you:
it finds teams that need their AI systems evaluated, builds public proof of your skill, and keeps you benchmarked against the market.

### Your inbox (bookmark these)
| What | Link | What you do |
|---|---|---|
| ❓ Questions for you | [blocked tickets](https://github.com/mohcinemadkour/eval-practice-team/issues?q=is%3Aopen+label%3Astatus%3Ablocked%2Cpipeline%3Ablocked) | Answer in one comment: Nova applies it on its next run |
| ✉️ Drafts to send | [draft-ready prospects](https://github.com/mohcinemadkour/eval-practice-team/issues?q=is%3Aopen+label%3Apipeline%3Adraft-ready) | Send it yourself, then tell the Team lead session "I sent #n" |
| ✅ Approved work | [PRs awaiting your merge](https://github.com/mohcinemadkour/eval-practice-team/pulls?q=is%3Aopen+label%3Aapproved-awaiting-merge) | Read Sentinel's table, then **Squash and merge** |
| 🗓️ Meeting briefs | [stand-up issues](https://github.com/mohcinemadkour/eval-practice-team/issues?q=is%3Aopen+label%3Atype%3Ameeting) | Posted Mon + Thu 10:30 (Morocco) for the 11:00 meeting |
| 📜 What happened | [run log](https://github.com/mohcinemadkour/eval-practice-team/issues?q=label%3Atype%3Arunlog) | One `RUN` line per agent run |

Easiest of all: open the **"Eval team · Team lead"** session in Claude Code and ask *"What's new, and do I need to do anything?"*

### Watch: meet the team (6 min, with narration)


https://github.com/user-attachments/assets/76f56c46-a674-41b7-9e9c-245dbf635580


Who the agents are, how meetings and escalations work, and how to train them.

### Watch: how to work with the team, step by step (6 min)
<!-- To play inline: edit this README on github.com and drag docs/media/how-to-work-with-your-team.mp4 (or the small copy) onto this line. -->
[![How to work with your agent team](docs/media/how-to-work-with-your-team-poster.jpg)](docs/media/how-to-work-with-your-team.mp4)

Eight scenarios: what's new, answering a question, merging approved work, sending an outreach draft, the Mon/Thu meeting,
a new idea or priority, correcting an agent, and pausing the team. Click the picture to download the MP4.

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
