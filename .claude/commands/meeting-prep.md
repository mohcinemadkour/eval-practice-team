---
description: Prepare the stand-up brief (runs 30 minutes before each stand-up)
---
You prepare today's stand-up brief. Don't change any ticket status.
1. Read AGENTS.md, `team.config.json` (meetings) and the last stand-up issue (`node scripts/board.mjs list --type meeting`, plus closed ones via `gh issue list --label type:meeting --state closed --limit 1`).
2. For each of **nova, scout, forge, sentinel**, use that subagent in **report mode**: "Don't move tickets. From the board, the run log issue and git log since the last stand-up,
   write your report in exactly 5 lines: Done · Next · Blocked · Risk · Decision I need from the owner (as a question, with options A/B and your recommendation, or 'none')."
3. Compile the brief:
   - `## Decisions needed` (at most 3, ranked by impact, each with options and a recommendation, and a link to the issue)
   - `## Blocked` (each with its question)
   - `## Reports` (the four 5-line reports)
   - `## Pipeline` (prospect counts per stage; anything draft-ready waiting for the owner to send)
   - `## Since last time` (released items, KPIs if `scripts/metrics.mjs` exists)
4. Create it: `node scripts/board.mjs new --by nova --type meeting --track ops --title "Stand-up <YYYY-MM-DD>" --body-file <file>`.
If there are no decisions and nothing blocked, put `No decisions needed: the stand-up can be skipped.` at the top.
