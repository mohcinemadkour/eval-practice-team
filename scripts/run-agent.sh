#!/usr/bin/env bash
# Headless run of one agent (used by GitHub Actions, cron, or by hand). Usage: scripts/run-agent.sh <nova|scout|forge|sentinel|meeting-prep>
set -euo pipefail
role="${1:?role}"; cd "$(dirname "$0")/.."
[ -f AGENTS_PAUSED ] && { echo "RUN $role paused"; exit 0; }
turns=$(node -e "const c=require('./team.config.json');console.log(c.max_turns['$role']||40)")
cmd="/${role}-run"; [ "$role" = meeting-prep ] && cmd="/meeting-prep"
agent_role="$role"; [ "$role" = meeting-prep ] && agent_role="nova"
mkdir -p runs
# Pass the repo's allow/deny lists explicitly: headless runs in an untrusted checkout ignore .claude/settings.json.
allow=$(node -e "console.log(require('./.claude/settings.json').permissions.allow.join(','))")
deny=$(node -e "console.log(require('./.claude/settings.json').permissions.deny.join(','))")
CLAUDE_AGENT_ROLE="$agent_role" claude -p "$cmd" --max-turns "$turns" --permission-mode acceptEdits \
  --allowedTools "$allow" --disallowedTools "$deny" \
  --output-format json > "runs/$role-$(date -u +%Y%m%dT%H%M%SZ).json"
echo "done: $role"
