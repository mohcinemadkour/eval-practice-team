---
description: Run one full team cycle (nova → scout → forge → sentinel), then show the board
---
Run these subagents **one after another** (never in parallel), one run each, as defined in AGENTS.md:
1. **nova**  2. **scout**  3. **forge**  4. **sentinel**
After each one, print its RUN line. At the end, print `node scripts/board.mjs list` and a 5-line summary for the human:
what moved, what is blocked and needs them (with issue numbers), and what happens on the next scheduled runs.
