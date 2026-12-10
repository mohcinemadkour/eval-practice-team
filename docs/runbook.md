# Runbook

## First-time setup (owner, about 30 minutes)
1. Create the GitHub repo (private), push this code, and connect it to Claude Code (Claude GitHub App).
2. `scripts/setup-repo.sh <owner/repo>`: creates the labels, branch protection and the starting backlog (12 tickets, 3 of them blocked with questions for you).
3. Fill in `practice/profile.md` and the `TODO(owner)` lines in `app/src/content.js`.
4. Clinic (when ready): create the Cloudflare D1 database (`cd app && npx wrangler d1 create eval-clinic`), put its id in `app/wrangler.toml`,
   `npx wrangler secret put ADMIN_TOKEN` and `VOTE_SALT`, add the GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, then set the repo variable `CLINIC_DEPLOY_ENABLED=true`.
   Put the public URL in `team.config.json → clinic_url`. In the Claude cloud environment, save the admin token as a network credential for that host (Nova's clinic access).
5. Schedules: create the cloud scheduled tasks (Claude can do this for you):
   | Task | Schedule | Prompt |
   |---|---|---|
   | Nova | every 6h | `/nova-run` |
   | Scout | daily, 07:00 local | `/scout-run` |
   | Forge | every 2h | `/forge-run` |
   | Sentinel | every 2h, offset by 1h | `/sentinel-run` |
   | Meeting prep | Mon and Thu at 10:30 (Africa/El_Aaiun) | `/meeting-prep` |
   Fallback without cloud tasks: cron or GitHub Actions calling `scripts/run-agent.sh <role>` with `ANTHROPIC_API_KEY`.

## Day to day
- Your inbox: issues labelled `status:blocked` and `pipeline:draft-ready`, plus the stand-up brief issue.
- Meetings: open Claude Code in this repo, then run `/standup`, `/weekly-review` or `/all-hands "question"`.
- Merging (human-merge mode): PRs labelled `approved-awaiting-merge` have been verified by Sentinel. Skim them and merge.

## When something goes wrong
| Situation | Do this |
|---|---|
| Agents misbehave or cost spikes | Commit an empty `AGENTS_PAUSED` file to `main`: every agent stops at step 0 |
| The clinic broke after a deploy | `cd app && npx wrangler rollback`, then open a P1 bug ticket |
| A ticket is stuck in-progress | Nova resets it after 24h; or `node scripts/board.mjs move <n> ready --by human --note "reset"` |
| An agent keeps making the same mistake | Training loop (specs/11): change one rule or example via a PR, then measure for a week |
| A secret was exposed | Rotate it at the provider, update the secret, and check the run logs |

## Dry run without GitHub
`BOARD_BACKEND=local node seed/backlog.mjs`, then `BOARD_BACKEND=local claude` and `/team-cycle`. The board lives in `.board/state.json`.

## Live setup (2026-12-09)
| Agent | Cloud session (claude.ai/code) | Schedule (Morocco time, UTC+1) |
|---|---|---|
| Nova | "Eval team · Nova (chief of staff)" | every 6 h; meeting prep Mon + Thu 10:30 |
| Forge | "Eval team · Forge (engineer)" | every 2 h |
| Sentinel | "Eval team · Sentinel (reviewer)" | every 2 h, offset 1 h |
| Scout | "Eval team · Scout (researcher)" | daily 06:17 |
| **You** | "Eval team · Team lead" | no schedule: your session for check-ins, `/standup`, `/weekly-review`, new tickets, rule changes |

Each schedule wakes the same long-lived session (it has the repo and GitHub access attached; a fresh session per run did not).
Schedules are stored in UTC, so if Morocco's offset changes (e.g. Ramadan), shift them in the scheduled-tasks list.
- **Pause everyone:** commit an empty `AGENTS_PAUSED` file to `main`; delete it to resume. Or disable the scheduled tasks.
- **Talk to one agent:** open its session and type, e.g. "Forge, why is #3 blocked?"
- **Branch protection:** set it yourself in GitHub → Settings → Branches → `main`: require the `ci` status check, no force-push (the cloud proxy refuses that API call).
