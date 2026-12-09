# 05 · Board Protocol (GitHub Issues + labels)

## 1. Ticket = GitHub issue

The issue body follows the template below, which is enforced by `board.mjs new` and `.github/ISSUE_TEMPLATE/ticket.md`:

```markdown
## Problem
<who is affected and why it matters — 1-3 sentences>

## User story
As a <user>, I want <capability> so that <benefit>.

## Acceptance criteria
- [ ] AC1: <observable, testable behaviour>
- [ ] AC2: ...

## Out of scope
- ...

## Source
Request-ID: 12, 17        <!-- Pulse request ids; used for dedupe -->
Requirement: FR-A0x       <!-- optional spec link -->

## Size
S | M     <!-- L is not allowed: PM must split -->
```

## 2. Labels

| Group | Labels | Rule |
|---|---|---|
| Status | `status:backlog` `status:ready` `status:in-progress` `status:in-review` `status:changes-requested` `status:done` `status:released` `status:blocked` | Exactly one per ticket |
| Priority | `priority:P1` `priority:P2` `priority:P3` | Exactly one |
| Type | `type:feature` `type:bug` `type:chore` `type:digest` | Exactly one |
| Owner (derived) | `agent:pm` `agent:engineer` `agent:reviewer` `human` | Set automatically from the status (§3) |
| Flags | `awaiting-human-merge` `seeded-bug` | Optional |

`scripts/setup-repo.sh` creates these labels idempotently (`gh label create --force`).

## 3. State machine & permissions

| From → To | PM | Engineer | Reviewer | Human | Side effects |
|---|:-:|:-:|:-:|:-:|---|
| (new) → backlog | ✅ | | | ✅ | AC section is required |
| backlog → ready | ✅ | | | ✅ | WIP(ready) ≤ 3. Pulse request → `planned` |
| ready → backlog | ✅ | | | ✅ | de-prioritise |
| ready → in-progress | | ✅ | | | WIP(in-progress) ≤ 1. Assigns the agent label |
| changes-requested → in-progress | | ✅ | | | |
| in-progress → in-review | | ✅ | | | requires an open PR containing `Closes #N` |
| in-review → done | | | ✅ | ✅ | PR merged (auto-merge) or `awaiting-human-merge` |
| in-review → changes-requested | | | ✅ | ✅ | requires a review with comments |
| done → released | ✅ | | | ✅ | requires the PR to be merged and a CHANGELOG entry. Pulse → `shipped` |
| any → blocked | ✅ | ✅ | ✅ | ✅ | `--note` must contain a question |
| blocked → backlog/ready | ✅* | | | ✅ | *only if the latest comment is from a human |
| any → closed (declined) | ✅ | | | ✅ | only from backlog |

Owner label derived from the status: backlog/ready/done → `agent:pm`; in-progress/changes-requested → `agent:engineer`;
in-review → `agent:reviewer`; blocked → `human`; released → none (issue closed).

## 4. Board CLI interface (`scripts/board.mjs`)

```
board list   [--status <s>] [--json]
board show   <n> [--json]
board new    --by <role> --title "<t>" --priority P1|P2|P3 --type feature|bug|chore --body-file <f>
board move   <n> <status> --by <role> --note "<text>" [--pr <num>]
board next   --for <engineer|reviewer|pm>     # prints the next ticket that role should take, or nothing
board find-request <request-id>               # dedupe helper: issue that references Request-ID
```

Behaviour:
- Every mutation: (1) re-reads the issue (claim-then-recheck), (2) validates the transition and the role, (3) checks the WIP limits,
  (4) swaps the status and owner labels in one REST call (`gh api`; GraphQL is unavailable in Claude Code cloud sessions), (5) posts an audit comment, `<!-- agent:<role> --> **<from> → <to>** — <note>`.
- Exit codes: `0` ok, `2` illegal transition, `3` WIP limit, `4` stale state (someone else moved it), `5` validation error.
- `--role human` is refused when `CI=true` or `CLAUDE_AGENT_ROLE` is set, so agents can't impersonate a human.
- Pure logic (the transition matrix, the template validator) lives in `scripts/board-core.mjs` and is unit-tested without network access.

## 5. Selection rules (`board next`)

- **Engineer:** an `in-progress` ticket assigned to it (resume) → `changes-requested` by priority then age → `ready` by priority then age.
- **Reviewer:** `in-review` by age (oldest first), skipping tickets whose PR CI is still pending.
- **PM:** none. The PM processes the whole board each run.

## 6. Concurrency

- Schedules are offset (see `03 §2`), so there's normally no overlap.
- If runs do overlap, the claim-then-recheck step in `move` returns exit 4, and the agent must stop and pick again.
- A ticket that has sat `in-progress` with no commit for more than 24h is reset to `ready` by the PM with a note (lease timeout).
