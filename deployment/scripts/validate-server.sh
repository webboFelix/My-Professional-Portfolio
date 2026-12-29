#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/my-portfolio}"
cd "$APP_DIR"

docker version >/dev/null
docker compose version >/dev/null
docker compose config --quiet

for service in caddy api frontend updater; do
  health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "my-portfolio-$service-1" 2>/dev/null || true)"
  echo "$service: ${health:-missing}"
done
