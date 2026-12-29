#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: restore.sh <backend-data-backup.tgz>" >&2
  exit 1
fi

BACKUP_FILE="$1"
test -r "$BACKUP_FILE" || { echo "Backup file is unreadable." >&2; exit 1; }

echo "Restoring into the existing portfolio-data volume. No database container will be removed."
backup_dir="$(dirname "$BACKUP_FILE")"
backup_name="$(basename "$BACKUP_FILE")"

docker run --rm \
  -v my-portfolio_portfolio-data:/data \
  -v "$backup_dir:/backup:ro" \
  alpine:3.21 sh -c "rm -rf /data/* /data/..?* /data/.[!.]* 2>/dev/null || true; tar -xzf '/backup/$backup_name' -C /data"
