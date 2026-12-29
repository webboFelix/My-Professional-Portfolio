#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/my-portfolio}"
SOURCE_FILE="${SOURCE_FILE:-$APP_DIR/secrets/production.enc.yaml}"
PRIVATE_KEY="${SOPS_AGE_KEY_FILE:-/etc/my-portfolio/age/production.key}"
RUNTIME_DIR="${RUNTIME_DIR:-/var/lib/my-portfolio/runtime-secrets}"

for command_name in sops python3 docker; do
  command -v "$command_name" >/dev/null || { echo "Missing required command: $command_name" >&2; exit 1; }
done
python3 -c 'import yaml' >/dev/null 2>&1 || { echo "Missing Python PyYAML package." >&2; exit 1; }
test -r "$PRIVATE_KEY" || { echo "Age private key is unavailable." >&2; exit 1; }
test -r "$SOURCE_FILE" || { echo "Encrypted secrets file is unavailable." >&2; exit 1; }

install -d -m 0700 "$RUNTIME_DIR"
umask 077

decrypted="$(mktemp)"
trap 'rm -f "$decrypted"' EXIT
SOPS_AGE_KEY_FILE="$PRIVATE_KEY" sops --decrypt "$SOURCE_FILE" > "$decrypted"

python3 - "$decrypted" "$RUNTIME_DIR" <<'PY'
import pathlib, sys, yaml

source = pathlib.Path(sys.argv[1])
runtime = pathlib.Path(sys.argv[2])
with source.open("r", encoding="utf-8") as handle:
    values = yaml.safe_load(handle)

allowed = {
    "TURSO_DATABASE_URL": "turso_database_url",
    "TURSO_AUTH_TOKEN": "turso_auth_token",
    "CLOUDINARY_CLOUD_NAME": "cloudinary_cloud_name",
    "CLOUDINARY_API_KEY": "cloudinary_api_key",
    "CLOUDINARY_API_SECRET": "cloudinary_api_secret",
    "CERTIFICATE_ADMIN_TOKEN": "certificate_admin_token",
    "RESEND_API_KEY": "resend_api_key",
}

if not isinstance(values, dict):
    raise SystemExit("Decrypted secrets file is invalid.")

for secret_name, file_name in allowed.items():
    value = values.get(secret_name)
    if not isinstance(value, str) or not value.strip():
        raise SystemExit(f"Missing required secret: {secret_name}")
    target = runtime / file_name
    target.write_text(value.strip(), encoding="utf-8")
    target.chmod(0o600)

runtime.chmod(0o700)
PY

echo "Runtime secrets decrypted with restrictive permissions."
