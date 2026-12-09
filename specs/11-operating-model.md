# 11 · Operating Model: how the owner works with the team

## Cadence
| Rhythm | When | Who | Mechanism | Output |
|---|---|---|---|---|
| Agent runs | Nova every 6h · Scout daily · Forge every 2h · Sentinel every 2h (+1h) | Agents | Cloud scheduled tasks → `/<role>-run` | Board moves, PRs, run-log lines |
| Meeting prep | 30 min before each stand-up | Nova, with every agent in report mode | `/meeting-prep` → a `type:meeting` issue | Brief: at most 3 decisions, blocked items, reports, pipeline |
| Stand-up | Mon and Thu 11:00 (Africa/El_Aaiun), 20 min (skip it if the brief says so) | Owner, with Claude chairing | `/standup` | Board moves, `type:decision` issues, rule-change PRs |
| Weekly review | Thu 11:00, right after the stand-up (45 min in total) | Owner, Nova, Scout | `/weekly-review` | Next week's top 3, KPI check, training change |
| Strategy | First Monday of the month, 11:00, 60 min (replaces that stand-up) | Owner | Weekly review plus specs 00/01/09 | Spec PRs: pass, pivot or stop per hypothesis |
| All-hands | Any time | Everyone | `/all-hands "<question>"` | A combined answer, then a decision |

## Escalation: what always reaches the owner
Pricing, legal and privacy questions · anything that contacts a real person · unclear intent · a 3rd failed review · spending money or paid data.
Mechanism: the ticket moves to `status:blocked` with a question, options and a recommendation. The owner answers in one comment, and Nova acts on the next run.
Prospect drafts wait in `pipeline:draft-ready`. Only the owner moves them to `sent`.

## Where answers live
Use the "Where to look" table in the operating manual. Every answer lands in exactly one place:
`type:decision` issue (operational) · `specs/09` (strategic) · `AGENTS.md` / agent prompt (a rule) · `specs/02` (a requirement) · a ticket (work).

## Training loop (about 5 min a day, plus the weekly review)
1. **Observe**: the run-log issue, rejected PRs, blocked items.
2. **Diagnose**: find the pattern (unclear criteria? missing rule? wrong tool?).
3. **Change one thing in one place**: a rule in AGENTS.md, an example in one agent's prompt, a new test, or the ticket template. Done as a PR, logged as a decision.
4. **Measure** for a week: first-pass approval, autonomy rate, lead time, cost per ticket (`scripts/metrics.mjs`). Roll back if there's no improvement.

## Safety switches
- Pause everything: create the file `AGENTS_PAUSED` on `main` (every agent exits at step 0). Remove it to resume.
- Roll back the clinic: `cd app && npx wrangler rollback` (the owner runs it).
- Autonomy: `team.config.json` → `"autonomy": "human-merge" | "auto-merge"`.
