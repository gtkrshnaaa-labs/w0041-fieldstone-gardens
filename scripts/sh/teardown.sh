#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

CONTAINER="w0041-fieldstone-gardens"
PROJECT="w0041-fieldstone-gardens"

if docker inspect "$CONTAINER" >/dev/null 2>&1; then
  echo "[*] Stopping and removing ${CONTAINER}..."
  docker rm -f "$CONTAINER" >/dev/null
else
  echo "[OK] ${CONTAINER} is not running."
fi

if docker network inspect "${PROJECT}_default" >/dev/null 2>&1; then
  docker network rm "${PROJECT}_default" >/dev/null || true
fi

echo "[OK] Container teardown complete."
