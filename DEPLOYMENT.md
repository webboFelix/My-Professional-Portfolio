# Docker Deployment Guide

## Architecture

The deployment runs three independent containers:

| Container | Technology | Host port | Internal port |
|---|---|---:|---:|
| `frontend` | Next.js 14, React 18 | 3000 | 3000 |
| `api` | Express 4, Node.js 20 | 5000 | 5000 |
| `updater` | Next.js 16, React 19 | 3001 | 3001 |

In the default IP mode, browse to `http://localhost` for the portfolio and
`http://localhost:3001` for the updater. The updater's host binding is restricted
to loopback; it is not exposed to other LAN devices by default.

The containers share a Docker bridge network named `cyber-portfolio_portfolio`. Docker DNS resolves `api` to the backend container. Turso, Cloudinary and Resend remain external services. No SQL container is created.

Browser-facing updater requests use same-origin `/api` paths. The updater's
server-side BFF forwards them to the API; the browser never receives an API
session token.

## Hosted Vercel + Render administrator authentication

The updater has no registration route. Create the sole administrator once with
the backend CLI after the API migration is available. The API also applies
pending additive migrations at startup; migration `0004_administrator_auth.sql`
does not modify existing portfolio rows.

### Render API environment

Set the existing server-side configuration in Render:

- `NODE_ENV=production`
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `CORS_ORIGIN`: exact public portfolio frontend origins only, such as
  `https://portfolio.example.com`. Do not use `*` and do not add the updater
  origin; Vercel calls Render server-to-server.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `RESEND_API_KEY`, `EMAIL_USER`
- Existing optional upload/conversion settings as needed.

No certificate admin token, API admin token, or session-signing key is needed
on Render. Login credentials are Argon2id hashes in Turso; sessions are opaque
random tokens stored only as SHA-256 hashes.

### Vercel updater environment

Set these server-side environment variables for the updater deployment:

- `BACKEND_API_URL=https://<your-render-service>.onrender.com/api`
- `BFF_COOKIE_SECRET`: generate at least 32 random bytes, for example with
  `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.

Vercel sets `NODE_ENV=production` for production deployments.
The public portfolio's separate Vercel project also needs
`BACKEND_API_URL=https://<your-render-service>.onrender.com/api` for its
server-side API rewrite and `NEXT_PUBLIC_SITE_URL` set to the public portfolio
origin for canonical and social preview URLs. The backend URL is configuration,
not a credential; it must not expose the Render database or Cloudinary secrets.

Never prefix either value with `NEXT_PUBLIC_`. Vercel-to-Render calls use HTTPS.
The updater encrypts the backend session token into its `HttpOnly`, `Secure`
production cookie; it never returns the raw token to browser JavaScript.
Mutating BFF requests also require a same-origin `Origin` header.

### Initial administrator and recovery

From a trusted machine or interactive server shell with backend dependencies
installed and `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` available:

```sh
cd backend
npm ci
npm run admin:create
```

The CLI applies migrations idempotently, asks for normalized email and name,
and prompts twice for a hidden password (minimum 12 characters). It refuses to
create a second administrator. There are no default credentials or public
signup endpoints.

For emergency access, use the same trusted backend shell:

```sh
npm run admin:password-reset
```

This server-side command asks for the administrator email and a hidden new
password, updates the Argon2id hash, records an audit event, and revokes every
existing session. No password-reset email endpoint is exposed.

Deploy the backend first and confirm `/api/health` is healthy, create the
administrator, then deploy the updater with its two server-side environment
variables. Sign in at `/login`; all dashboard pages and administrative API
operations are authenticated at both the updater BFF and the backend.

## 1. Configure Secrets

Copy the root environment template:

```sh
cp .env.example .env
```

Edit `.env` and configure:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `BFF_COOKIE_SECRET` (mounted from `SECRETS_DIR/bff_cookie_secret`)
- `RESEND_API_KEY`
- `EMAIL_USER`

Generate `BFF_COOKIE_SECRET` with the command above and store it in the
file-backed secret, not in an image or browser-visible variable. In Docker,
the updater and API use the private Compose bridge; the hosted Vercel/Render
deployment must use HTTPS.

`CORS_ORIGIN` must contain exact public frontend origins, for example:

```text
http://localhost:3000
```

## 2. Local Development

Local development remains separate from Docker:

```sh
cd backend
npm ci
npm run dev

cd ../frontend
npm ci
npm run dev

cd ../updater
npm ci
npm run dev
```

Backend local defaults use port `5000`. Frontend uses port `3000`, and updater uses port `3001`. Copy the relevant `.env.example` files to `.env`, `.env.local` or `.env.local.example` as appropriate and use localhost URLs for browser-facing configuration.

## 3. Production Build

Build all images:

```sh
docker compose build
```

Build and start in one command:

```sh
docker compose up -d
```

Compose waits for the API database health check before starting the two Next.js applications.

Create the administrator once in the running API container's interactive
terminal:

```sh
docker compose exec api npm run admin:create
```

The API container uses the same mounted Turso secrets as the running service.
Do not add administrator creation to startup scripts or container entrypoints.

Seed the initial published Cheatsheets catalog once the API is connected to
Turso. This command applies pending migrations and adds the eight starter
disciplines and their reviewed subsections. It is idempotent and does not
overwrite content that an administrator has edited:

```sh
docker compose exec api npm run cheatsheets:seed
```

For local development, run `npm run cheatsheets:seed` from `backend/` after
configuring its Turso environment. Do not run the seed against production
without reviewing the starter content and confirming that adding it is intended.
New guides and later content updates should be managed through the authenticated
updater at `/cheatsheets`.

### Cheatsheet document migration and Markdown sync

Migrations `0006_cheatsheet_markdown_storage.sql` and
`0007_cheatsheet_upload_recovery.sql` are additive, but the API applies pending
migrations during startup. Before deploying a backend version that contains a
new migration, create a private Turso dump and verify that it can be restored
locally. Do not place the dump in the repository or a public artifact: it
contains the database's existing portfolio and administrator records.

In PowerShell, authenticate the Turso CLI first, set the database name, and save
the dump outside the repository:

```powershell
$databaseName = "your-turso-database"
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDirectory = Join-Path $env:USERPROFILE "turso-backups"
New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null
$backupPath = Join-Path $backupDirectory "before-cheatsheet-documents-$stamp.sql"
turso db shell $databaseName .dump | Set-Content -Path $backupPath -Encoding utf8
if ($LASTEXITCODE -ne 0) { throw "Turso database dump failed." }
```

Verify the dump by restoring it to a new local SQLite file and checking its
integrity before deploying:

```powershell
$restorePath = Join-Path $backupDirectory "cheatsheet-restore-check-$stamp.db"
$readDumpCommand = '.read "' + $backupPath + '"'
sqlite3 $restorePath $readDumpCommand
if ($LASTEXITCODE -ne 0) { throw "Local restore check failed." }
sqlite3 $restorePath "PRAGMA integrity_check;"
```

Keep the verified dump in access-controlled storage until after the deployment
and post-migration checks succeed. Then deploy the API; its normal startup
applies the additive migration. Confirm the API health check and verify the
`cheatsheet_documents` and `cheatsheet_document_versions` tables before using
the sync controls.

Markdown files under `content/cheatsheets/` remain the source-controlled
documents. From `backend/`, `npm run cheatsheets:sync` performs a read-only
preview by default. The authenticated updater's Cheatsheets page provides the
same preview, followed by an explicit confirmation field for uploads. Uploads
use the existing server-side Cloudinary configuration with raw resources;
unchanged hashes are skipped, conflicting existing content is preserved by
default, and explicitly permitted updates receive a new version. Confirmed
URLs/version metadata are saved to Turso. Failed or pending uploads remain
visible for retry. The sync never deletes Cloudinary assets or local Markdown
files.

The CLI upload mode is also explicitly gated:

```powershell
npm run cheatsheets:sync -- --upload --confirm=SYNC
```

For a single discipline batch, add `--disciplines=cloud-computing,cloud-security`.
Conflicting existing section/document content is preserved by default. Bulk
replacement requires both `--allow-updates` and the stronger
`--confirm=SYNC_AND_UPDATE` confirmation.

Run upload mode only after the backup, migration, Cloudinary configuration, and
preview report have all been verified. Do not copy Cloudinary credentials into
browser code or updater environment variables.

## 4. Verify Services

Check container state:

```sh
docker compose ps
```

Test public endpoints:

```sh
curl http://localhost:3000/
curl http://localhost:3001/
curl http://localhost:5000/health
curl http://localhost:5000/api/health
```

The API health endpoint must report:

```json
{"status":"ok","database":"connected"}
```

## 5. Logs

Follow all logs:

```sh
docker compose logs -f
```

Follow one service:

```sh
docker compose logs -f api
docker compose logs -f frontend
docker compose logs -f updater
```

Containers retain at most five 10 MB JSON log files per service.

## 6. Updating Containers

Pull source changes and rebuild:

```sh
docker compose build --pull
docker compose up -d --remove-orphans
```

To update one service:

```sh
docker compose build frontend
docker compose up -d --no-deps frontend
```

Compose restarts containers with `unless-stopped`.

## 7. Persistent Data

The backend uses the named Docker volume `backend-data` mounted at `/app/data`. Current cloud-based uploads remain in Cloudinary; the volume protects any local workflow data already used by the application.

Inspect it with:

```sh
docker volume ls
docker volume inspect cyber-portfolio_backend-data
```

Removing the volume deletes local backend data:

```sh
docker compose down -v
```

## 8. Troubleshooting

### Required variable error

Docker Compose reports a missing interpolation variable before starting. Add the named value to `.env`.

### API reports database unavailable

Verify `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, then inspect:

```sh
docker compose logs api
docker compose exec api node -e "fetch('http://127.0.0.1:5000/api/health').then(r=>r.text()).then(console.log)"
```

### Frontend or updater cannot reach the API

Confirm the containers are healthy:

```sh
docker compose ps
docker compose exec frontend node -e "fetch('http://api:5000/api/health').then(r=>r.text()).then(console.log)"
docker compose exec updater node -e "fetch('http://api:5000/api/health').then(r=>r.text()).then(console.log)"
```

The Next.js configuration deliberately uses `http://api:5000/api` for server-side container traffic. Browser requests should use relative `/api` paths.

### Administrator sign-in or management requests fail

Confirm the API migration completed, the sole administrator exists, and the
updater has `BACKEND_API_URL` plus a 32-byte `BFF_COOKIE_SECRET`. Clear the
`admin_session` cookie after changing the BFF secret. For lost access, run
`npm run admin:password-reset` from a trusted backend environment.

### LibreOffice preview conversion fails

Check that the API image contains both LibreOffice and fonts:

```sh
docker compose exec api soffice --headless --version
docker compose exec api fc-list | grep -i "Liberation"
```

The document conversion code uses `LIBREOFFICE_PATH`, defaulting to `soffice`.

### PWA assets or static files fail

Rebuild after changing `public/`, and confirm the standalone image copied `.next/static` and `public`:

```sh
docker compose build --no-cache frontend updater
docker compose up -d
```
