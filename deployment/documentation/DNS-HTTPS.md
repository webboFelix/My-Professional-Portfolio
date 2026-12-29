# DNS and HTTPS Modes

## Deployment modes

Set `PUBLIC_MODE`, `CADDYFILE`, `PORTFOLIO_DOMAIN`, and `UPDATER_DOMAIN` in the server `.env` file.

### Temporary IP-only HTTP

```dotenv
PUBLIC_MODE=ip
CADDYFILE=./deployment/caddy/Caddyfile.ip
PORTFOLIO_DOMAIN=
UPDATER_DOMAIN=
```

Caddy publishes ports 80 and 443 but serves HTTP on port 80 for IP testing. Browsing `http://SERVER_PUBLIC_IP/` is supported. Public HTTPS certificates for a bare IP are not assumed.

### DuckDNS or purchased domain

Configure DNS so the public hostname resolves to the server public IP:

```dotenv
PUBLIC_MODE=dns
CADDYFILE=./deployment/caddy/Caddyfile.dns
PORTFOLIO_DOMAIN=myportfolio.duckdns.org
UPDATER_DOMAIN=admin.myportfolio.duckdns.org
ACME_EMAIL=administrator@example.com
```

Caddy obtains a trusted certificate through the ACME HTTP challenge. Ports 80 and 443 must be reachable from the internet. DNS changes, firewall rules and reverse proxy settings are required before issuance.

### Local HTTPS

```dotenv
PUBLIC_MODE=local
CADDYFILE=./deployment/caddy/Caddyfile.local
```

Caddy uses its local certificate authority. Browsers may warn until the local root certificate is trusted. This mode is for development and LAN testing, not public internet certificates.

## DuckDNS IP updates

Store the DuckDNS token outside Git:

```bash
sudo install -d -m 700 /etc/my-portfolio/duckdns
echo 'YOUR_DUCKDNS_TOKEN' | sudo tee /etc/my-portfolio/duckdns/token >/dev/null
sudo chmod 600 /etc/my-portfolio/duckdns/token
```

Update DNS:

```bash
DUCKDNS_DOMAIN=myportfolio bash deployment/scripts/update-duckdns.sh
```

Schedule updates from cron:

```cron
*/5 * * * * DUCKDNS_DOMAIN=myportfolio /opt/my-portfolio/deployment/scripts/update-duckdns.sh >/dev/null 2>&1
```

From Windows:

```powershell
.\deployment\scripts\Update-DuckDNS.ps1 -Domain "myportfolio" -TokenFile "C:\secure\duckdns-token.txt"
```

The token file must never be committed or copied into Docker build contexts.

## Firewall

Open:

- TCP 80 for ACME HTTP validation and HTTP redirect
- TCP 443 for public HTTPS

Do not publish Docker ports for the API or updater. Confirm Docker's published ports:

```bash
docker compose ps
docker ps --format '{{.Names}} {{.Ports}}'
```

Only Caddy should show `0.0.0.0:80` and `0.0.0.0:443`.

## Certificate troubleshooting

Verify DNS:

```bash
getent hosts myportfolio.duckdns.org
curl -I http://myportfolio.duckdns.org/
```

Test HTTPS and certificate chain:

```bash
curl -Iv https://myportfolio.duckdns.org/
openssl s_client -connect myportfolio.duckdns.org:443 -servername myportfolio.duckdns.org </dev/null
```

Caddy logs can reveal challenge and renewal failures:

```bash
docker compose logs caddy
docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile
```

Caddy renews certificates automatically. If issuance fails, verify DNS propagation, public TCP 80 reachability, upstream ACME rate limits and firewall/NAT rules.
