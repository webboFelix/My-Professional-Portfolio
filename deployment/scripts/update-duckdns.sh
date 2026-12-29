#!/usr/bin/env bash
set -Eeuo pipefail

DOMAIN="${DUCKDNS_DOMAIN:-}"
TOKEN_FILE="${DUCKDNS_TOKEN_FILE:-/etc/my-portfolio/duckdns/token}"

if [[ -z "$DOMAIN" || "$DOMAIN" == *.* ]]; then
  echo "DUCKDNS_DOMAIN must contain the subdomain name only, for example: myportfolio." >&2
  exit 1
fi
test -r "$TOKEN_FILE" || { echo "DuckDNS token file is unavailable." >&2; exit 1; }

token="$(tr -d '\r\n' < "$TOKEN_FILE")"
test -n "$token" || { echo "DuckDNS token file is empty." >&2; exit 1; }

# Sending the token through curl's stdin config avoids placing it in argv,
# shell history or application configuration.
printf 'url = "https://www.duckdns.org/update?domains=%s&verbose=true"\n' "$DOMAIN" |
  curl --fail --silent --show-error --config - --data-urlencode "token=$token"
