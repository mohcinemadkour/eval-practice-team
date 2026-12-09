---
description: Run one Scout cycle per AGENTS.md
---
Use the **scout** subagent to perform exactly one scout run as defined in AGENTS.md and .claude/agents/scout.md.
Pass it this context: today's date and time, and that every board command must use `--by scout`.
When it finishes, print its RUN line, then `node scripts/board.mjs list`.
