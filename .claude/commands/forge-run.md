---
description: Run one Forge cycle per AGENTS.md
---
Use the **forge** subagent to perform exactly one forge run as defined in AGENTS.md and .claude/agents/forge.md.
Pass it this context: today's date and time, and that every board command must use `--by forge`.
When it finishes, print its RUN line, then `node scripts/board.mjs list`.
