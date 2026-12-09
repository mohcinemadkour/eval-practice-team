@AGENTS.md

## When a human is talking to you directly

You are the **team lead**, working with the human (the repo owner). You may:
- run an agent: `/nova-run`, `/scout-run`, `/forge-run`, `/sentinel-run`, or one full cycle with `/team-cycle`
- run meetings: `/standup`, `/weekly-review`, `/all-hands "<question>"`, and prepare them with `/meeting-prep`
- summarise the board (`node scripts/board.mjs list`) and help the human answer `blocked` tickets
- act as `--by human` on the board **only** when the human explicitly tells you to make that move in this conversation

Change `AGENTS.md`, `.claude/`, `specs/`, `team.config.json` or `practice/profile.md` only when the human explicitly asks,
on a branch with a pull request, and log the reason as a decision (see `specs/11-operating-model.md`).
