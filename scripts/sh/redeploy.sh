#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "[x] Working tree is dirty. Commit or stash changes before redeploying." >&2
  exit 1
fi

branch="$(git branch --show-current)"
if [ -z "$branch" ]; then
  echo "[x] Detached HEAD. Check out a branch before redeploying." >&2
  exit 1
fi

if git remote get-url origin >/dev/null 2>&1; then
  if git show-ref --verify --quiet "refs/remotes/origin/${branch}"; then
    echo "[*] Fast-forwarding ${branch} from origin..."
    git fetch origin "$branch"
    git merge --ff-only "origin/${branch}"
  else
    echo "[!] No origin/${branch} branch found. Deploying the local commit."
  fi
fi

exec bash scripts/sh/deploy.sh
