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

Browser-facing requests use same-origin `/api` paths. The Next.js servers convert those requests to `http://api:5000/api` over Docker service DNS.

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
- `CERTIFICATE_ADMIN_TOKEN`
- `RESEND_API_KEY`
- `EMAIL_USER`

`CERTIFICATE_ADMIN_TOKEN` must be the same strong value in the API and updater containers. A 32-character minimum is enforced by the application. Never build this value into an image or add it to `.env.example`.

`CORS_ORIGIN` must contain the exact browser origins, for example:

```text
http://localhost:3000,http://localhost:3001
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

### Certificate administration fails

Confirm the updater and API receive the same strong `CERTIFICATE_ADMIN_TOKEN` and that the API is healthy. Clear the browser certificate-admin cookie after changing the token.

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
