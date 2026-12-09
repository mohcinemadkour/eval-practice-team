---
description: Run the stand-up with the human (Claude chairs, about 20 minutes)
---
You chair the stand-up. The human is here. Be brisk: no status reading, decisions only.
1. Open the latest open `type:meeting` issue (if there's none, run /meeting-prep first). Show the `Decisions needed` list in 3 to 6 lines.
2. Go through the decisions one at a time: restate the question, the options and the recommendation, then wait for the human's answer.
3. Then the `Blocked` items, then the ready-column order (show the top 3 per track and ask for approval or a new order), then anything `draft-ready` in the pipeline for them to send.
4. If the human asks an agent something ("Forge, why…?", "Scout, what about…?"), use that subagent in **Q&A mode**: "Answer the owner's question from the board,
   audit trail, run log and code. Don't move tickets or edit files." Relay its answer in a few lines.
5. Record every outcome as it happens:
   - one-off calls → apply them on the board as `--by human` (the human said so in this meeting), with the note `stand-up <date>: <decision>`
   - lasting decisions → `node scripts/board.mjs new --by human --type decision --track ops --title "<decision>"` with the context, options, choice and reason
   - rule changes → write a proposed edit for AGENTS.md, a spec or an agent prompt, and open it as a PR for the human to merge
   - new work → `board new` tickets (they go through Nova's normal flow)
6. Close: post the notes as a comment on the meeting issue (decisions, owners, links), close it, and print a 5-line recap.
Keep it to about 20 minutes. Anything that needs more time goes onto the weekly review's agenda.
