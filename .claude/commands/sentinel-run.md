---
description: Run one Sentinel cycle per AGENTS.md
---
Use the **sentinel** subagent to perform exactly one sentinel run as defined in AGENTS.md and .claude/agents/sentinel.md.
Pass it this context: today's date and time, and that every board command must use `--by sentinel`.
When it finishes, print its RUN line, then `node scripts/board.mjs list`.
