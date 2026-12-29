#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/my-portfolio}"
cd "$APP_DIR"

for command_name in docker sops; do
  command -v "$command_name" >/dev/null || { echo "Missing required command: $command_name" >&2; exit 1; }
done

command -v python3 >/dev/null || { echo "Missing required command: python3" >&2; exit 1; }
python3 -c 'import yaml' >/dev/null 2>&1 || { echo "Missing Python PyYAML package." >&2; exit 1; }

docker compose version >/dev/null
test -f "$APP_DIR/secrets/production.enc.yaml" || { echo "Missing encrypted secrets file." >&2; exit 1; }
bash deployment/scripts/decrypt-secrets.sh

export SECRETS_DIR="${RUNTIME_DIR:-/var/lib/my-portfolio/runtime-secrets}"
docker compose config --quiet
docker compose build

# Rolling image tags and health gates prevent an image replacement from being
# declared successful before all dependencies are healthy.
docker compose up -d --remove-orphans
docker compose ps
