#!/usr/bin/env bash
# One-time GitHub setup, run by the owner: labels, branch protection, starting backlog.
# Usage: scripts/setup-repo.sh <owner/repo>
set -euo pipefail
repo="${1:?usage: setup-repo.sh <owner/repo>}"
lbl() { gh label create "$1" --repo "$repo" --color "$2" --description "${3:-}" --force >/dev/null; }
for s in backlog ready in-progress in-review changes-requested done released; do lbl "status:$s" 1240e0; done
lbl status:blocked d9452f "Needs the owner: answer the question in the last comment"
for s in identified researched draft-ready sent in-conversation won lost parked; do lbl "pipeline:$s" 1fc8a5; done
lbl pipeline:blocked d9452f "Needs the owner: answer the question in the last comment"
for p in P1 P2 P3; do lbl "priority:$p" ffa928; done
for t in feature bug chore research case-study digest meeting decision prospect runlog; do lbl "type:$t" a86bff; done
for t in build market ops; do lbl "track:$t" 4f7dff; done
for o in nova scout forge sentinel human; do lbl "owner:$o" c9d4ff; done
lbl approved-awaiting-merge 39d98a "Sentinel verified; the owner merges (human-merge mode)"
echo "labels ok"
gh api -X PUT "repos/$repo/branches/main/protection" --input - >/dev/null <<JSON
{"required_status_checks":{"strict":true,"contexts":["ci"]},"enforce_admins":false,
 "required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false,"required_linear_history":true}
JSON
echo "branch protection ok (PR checks 'ci' required, no force-push)"
GH_REPO="$repo" node seed/backlog.mjs
echo "seed backlog ok: next, run /team-cycle or create the scheduled tasks (see docs/runbook.md)"
