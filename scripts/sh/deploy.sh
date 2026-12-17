#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

PROJECT="w0041-fieldstone-gardens"
CONTAINER="w0041-fieldstone-gardens"
HOST_PORT="${HOST_PORT:-4350}"
export HOST_PORT

echo "=============================================="
echo " Fieldstone Gardens - Deploy"
echo "=============================================="

command -v docker >/dev/null 2>&1 || {
  echo "[x] Docker is not installed or not on PATH." >&2
  exit 1
}

docker info >/dev/null 2>&1 || {
  echo "[x] Docker daemon is not running." >&2
  exit 1
}

if command -v ss >/dev/null 2>&1 && ss -ltnH "sport = :${HOST_PORT}" | grep -q .; then
  owner="$(docker ps --filter "publish=${HOST_PORT}" --format '{{.Names}}' | head -n 1)"
  if [ "$owner" != "$CONTAINER" ]; then
    echo "[x] Port ${HOST_PORT} is already in use${owner:+ by container ${owner}}." >&2
    echo "    Stop that process or run: HOST_PORT=4450 ./scripts/sh/deploy.sh" >&2
    exit 1
  fi
fi

# shellcheck source=scripts/sh/host-budget.sh
source scripts/sh/host-budget.sh

echo "[*] Building immutable nginx image..."
docker compose -f docker/docker-compose.yml -p "$PROJECT" build

echo "[*] Starting the site with hard resource caps..."
docker compose -f docker/docker-compose.yml -p "$PROJECT" up -d --remove-orphans

echo "[*] Waiting for the container healthcheck..."
status="starting"
for _ in $(seq 1 30); do
  status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}starting{{end}}' "$CONTAINER" 2>/dev/null || echo missing)"
  if [ "$status" = "healthy" ]; then
    break
  fi
  sleep 1
done

if [ "$status" != "healthy" ]; then
  echo "[x] Container failed to become healthy (status: ${status})." >&2
  docker compose -f docker/docker-compose.yml -p "$PROJECT" logs --tail 40 web >&2 || true
  exit 1
fi

echo "[OK] Site is live at http://127.0.0.1:${HOST_PORT}"
echo "[OK] Container ${CONTAINER} is healthy and capped at ${CONTAINER_CPUS} CPUs / ${CONTAINER_MEM_MB}MB"
