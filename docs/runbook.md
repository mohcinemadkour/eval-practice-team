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
