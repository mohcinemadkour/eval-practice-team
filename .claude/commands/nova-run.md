---
description: Run one Nova cycle per AGENTS.md
---
Use the **nova** subagent to perform exactly one nova run as defined in AGENTS.md and .claude/agents/nova.md.
Pass it this context: today's date and time, and that every board command must use `--by nova`.
When it finishes, print its RUN line, then `node scripts/board.mjs list`.
