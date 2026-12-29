#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/my-portfolio}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/my-portfolio}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

docker run --rm \
  -v my-portfolio_portfolio-data:/data:ro \
  -v "$BACKUP_DIR:/backup" \
  alpine:3.21 tar -czf "/backup/backend-data-$STAMP.tgz" -C /data .

tar -czf "$BACKUP_DIR/config-$STAMP.tgz" \
  -C "$APP_DIR" docker-compose.yml deployment/caddy/Caddyfile .env.example secrets/production.enc.yaml

chmod 600 "$BACKUP_DIR"/*
echo "Backup created under $BACKUP_DIR with timestamp $STAMP."
