# 👋 Hi, I'm Felix Webbo

### Cybersecurity Analyst | Aspiring VAPT Engineer | Cloud & Network Security Enthusiast

I am a cybersecurity professional with a strong foundation in Vulnerability Assessment and Penetration Testing (VAPT), Web Application Security, Cloud Security, Network Security, and Security Automation.

---

## 🛡️ Areas of Interest

- Vulnerability Assessment & Penetration Testing (VAPT)
- Web Application Security Testing
- Cloud Security
- Network Security
- Security Automation with Python
- Threat Detection & Analysis

---

## 🚀 Currently Working On

- Building cybersecurity automation tools with Python
- Cloud security and IAM security research
- Vulnerability assessment and web application testing
- Security-focused projects and hands-on labs

---

## 🎓 Certifications

- Cloud & Network Security Analyst – Cyber Shujaa
- Ethical Hacking Certifications
- Cybersecurity Fundamentals Certifications

---

## 🧰 Tools & Technologies

### Security

- Burp Suite
- Nmap
- Wireshark
- Metasploit
- Kali Linux

### Cloud

- AWS
- Azure
- GCP
- IAM

### Programming & Automation

- Python
- Bash
- PowerShell
- JavaScript

---

## 🤝 Let's Connect

📧 **Email:** felixwebbo.fw@gmail.com

💼 **LinkedIn:** [linkedin.com/in/webboFelix](https://linkedin.com/in/webbofelix)

💻 **GitHub:** [github.com/webboFelix](https://github.com/webboFelix)

📍 **Location:** Nairobi, Kenya

---

> Securing today, automating the future, and continuously learning to stay ahead of emerging threats.

## DevSecOps

The GitHub Actions workflow in `.github/workflows/devsecops.yml` runs on pushes to `main`/`master`, pull requests, weekly, and on demand. It checks dependency vulnerabilities (npm audit), TypeScript static analysis and production builds, CodeQL SAST, repository secrets (Gitleaks), generates an SPDX SBOM artifact, scans the portfolio frontend with an OWASP ZAP baseline DAST scan, and builds/scans Docker images with Trivy. Medium, high, and critical findings block image creation/publishing and Vercel deployment. On the repository's default branch, successfully scanned images are published to GitHub Container Registry and the public frontend deploys to Vercel. Configure the `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` repository secrets to enable deployment.

## Document uploads

The updater supports Markdown, PDF, `.ppt`, and `.pptx` uploads. Document binaries and generated presentation previews live in Cloudinary; Turso stores document metadata and Cloudinary URLs only. Post, lab, and project write-ups continue to use their `writeUp` and `writeUpPreview` URL fields. Legacy Cloudinary assets are not moved or overwritten by application updates.

No application authentication is configured, as requested. The updater API is publicly reachable: callers can read drafts and contact messages, change/delete content, and upload/delete files. CORS is not an access-control boundary. Do not upload confidential documents or personal information; use hosting/network restrictions if public API access is not acceptable. Uploads are limited to 25 MB per file by default and 50 document uploads per IP per 15 minutes. Set `DOCUMENT_MAX_FILE_SIZE_MB` on the backend and the matching `NEXT_PUBLIC_DOCUMENT_MAX_FILE_SIZE_MB` in the updater.

### Setup and deployment

1. Copy `backend/.env.example` to `backend/.env`. Configure `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, Cloudinary, Resend, upload settings, and comma-separated `CORS_ORIGIN` entries for both frontend and updater origins. Turso credentials are backend-only; do not use `NEXT_PUBLIC_` names for them.
2. From `backend`, run `npm install` and `npm run db:migrate`. The API also applies unapplied, version-controlled SQL migrations at startup.
3. Install LibreOffice Impress on a non-Docker backend host and set `LIBREOFFICE_PATH` to its `soffice` executable. The backend Docker image installs LibreOffice and runs it as the unprivileged `node` user.
4. The Appwrite import was completed and verified on 2026-12-28. No Appwrite credentials or SDK are needed to run the application; the original Appwrite database remains untouched as a backup. The ignored migration report is under `backend/migration-reports/`.
5. Rebuild and deploy the backend image (`docker compose build api` then `docker compose up -d api`). Set the updater's server-side `BACKEND_API_URL` to the backend API root ending in `/api`; `NEXT_PUBLIC_API_URL` remains a compatibility fallback. Set the matching updater document-size variable.
6. Deploy the updater and frontend with the existing process. The updater edits site content; the frontend displays it. The updater is not an application release distributor.

### Render deployment checks

For a Render backend Web Service, set the root directory to `backend`, the build command to `npm install`, and the start command to `npm start`. Configure `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the backend service environment; set `CORS_ORIGIN` to the deployed frontend and updater origins where needed. Do not hardcode `PORT`; Render provides it. Startup logs identify the failing startup step and a redacted error summary.

Set `BACKEND_API_URL` on the frontend service to the backend service's public origin (for example, `https://your-api.onrender.com`). The Next.js rewrite adds `/api` automatically; rebuild/redeploy the frontend after changing this setting. Check `https://your-api.onrender.com/api/health` to confirm the API can reach Turso. If the frontend still returns 404, verify the rewrite target and the requested endpoint path; if the API does not start, inspect the backend startup step and verify its database environment variables and Turso access.

Backend runtime variables are listed in [`backend/.env.example`](backend/.env.example): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `EMAIL_USER`, `RESEND_API_KEY`, `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `DOCUMENT_MAX_FILE_SIZE_MB`, and `LIBREOFFICE_PATH`. The updater uses `BACKEND_API_URL` and `NEXT_PUBLIC_DOCUMENT_MAX_FILE_SIZE_MB` as shown in [`updater/.env.example`](updater/.env.example). No Appwrite configuration is used by the application. No authentication-provider variables are needed because application authentication was intentionally omitted.

The frontend and updater call same-origin `/api` routes. Configure server-side `BACKEND_API_URL` as the backend API root ending in `/api`; the Next.js rewrite proxies requests to Express, so browser clients do not need cross-origin access to the API. `NEXT_PUBLIC_API_URL` is accepted as a compatibility fallback, but new deployments should use `BACKEND_API_URL`. Docker Compose supplies the internal API service URL for the frontend proxy.

### Document API

- `POST /api/upload/documents` — multipart field `file`; validates the extension, MIME type and file signature, stores the original in Cloudinary, and converts PowerPoint to a separate PDF preview. The database stores metadata and Cloudinary URLs, not file bytes.
- `GET /api/upload/documents` — lists registered document metadata.
- `GET /api/upload/documents/:id/preview` and `/download` — serve the preview and original from Cloudinary.
- `PUT /api/upload/documents/:id` — updates the document title and description.
- `DELETE /api/upload/documents/:id` — deletes the original, generated preview, and metadata.
- `POST /api/upload/markdown` — existing Markdown endpoint and response contract; now rejects invalid UTF-8/binary content.
- `POST /api/upload/writeup` — public Cloudinary write-up upload for portfolio posts, labs, and projects.

### Public portfolio terminal and certifications

The public homepage terminal is a simulated, allowlisted portfolio interface. It does not execute shell commands, SQL, or arbitrary URLs. Data commands use paginated public read endpoints:

- `GET /api/portfolio/stats` — counts public projects, published labs/posts/videos, and published certificates.
- `GET /api/portfolio/:collection?page=1&limit=20&search=...&category=...` — public pages for projects, labs, posts, and videos; `limit` is capped at 100.
- `GET /api/portfolio/:collection/:id` — public record details; unpublished posts and labs are not returned.
- `GET /api/portfolio/:collection/categories` — categories derived from the collection's stored public tags/platform fields.
- `GET /api/certificates?page=1&limit=20&search=...&issuer=...&category=...` and `/api/certificates/:id` — published certificates only.
- `GET /api/certificates/categories` — published certificate categories and issuers.
- `GET /api/health` — checks the API's Turso connection for the terminal's `ping portfolio` command.

These read endpoints are rate-limited and do not return legacy permission metadata or certificate storage keys. Migration `backend/migrations/0003_certificates.sql` creates the certificates table. The updater includes a certificate manager at `/certifications` for PDF/image uploads, draft/publish status, and public certificate management.

Certificate writes require a strong `CERTIFICATE_ADMIN_TOKEN` configured server-side in both `backend/.env` and `updater/.env.local`. Keep the values identical and never prefix them with `NEXT_PUBLIC_`. Generate a random token with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. The updater exchanges it for an eight-hour, HTTP-only, same-site session; the backend independently verifies the token on certificate write endpoints. Certificate uploads accept PDF, PNG, JPG, and WebP files up to 10 MB by default. Run `npm run db:migrate` from `backend/` before deploying if the schema has not already been applied.

The updater is a separately deployed CMS, not an application self-updater: there is no release packaging or automatic update manifest in this repository. Deploy the changed API, updater, and frontend components with the normal service build/deploy process. Uploaded files remain in Cloudinary and are not overwritten by application updates.

## Progressive Web App

The public Next.js portfolio can be installed as **My Portfolio** on supported desktop browsers and Android Chrome. It is a website/PWA, not an Android APK. The manifest, service worker, offline fallback, install/update controls, and branded icons live in `frontend/public` and `frontend/components/PWA`; no additional PWA dependency or second application is used.

### Installation

- **Windows Chrome or Edge:** While the site is not installed, it shows **Install desktop app**. Click it to use the browser's native install prompt when available; otherwise, open **How to install** for the browser menu steps.
- **Android Chrome:** While the site is not installed, it shows **Install Android app**. Click it to use the native install prompt when available; otherwise, open **How to install** and choose Chrome's **⋮ → Install app / Add to Home screen** menu. Launching the installed shortcut opens in standalone display mode.
- These are browser-installed PWAs, not separate Windows `.exe` or Android `.apk` downloads.
- Service workers require HTTPS; localhost is allowed for development. Vercel provides HTTPS for deployed sites. When self-hosting the frontend container, terminate TLS at the deployment's reverse proxy and serve the site over HTTPS.

The browser creates its supported launch/splash experience from the manifest background color and app icon. Supported browsers open the PWA in standalone mode without normal browser navigation controls. The app preserves its existing responsive navigation and local access-gate behavior; the service worker does not cache authentication state, API responses, or documents.

The updater is also installable as **Portfolio Admin**. Its manifest and service worker provide an offline notice only; management pages, API responses, and portfolio records are never cached, so editing content still requires a connection.

### Configuration and icons

`frontend/public/manifest.webmanifest` sets the app name (`My Portfolio`), short name (`Portfolio`), `/` start URL and scope, standalone display, any orientation, and the existing brand colors (`#00ff9d` theme and `#050a0f` background). `frontend/app/layout.tsx` adds manifest, standard icon, and Apple touch icon metadata.

The PNG icons under `frontend/public/icons` are rendered from the existing circuit-hexagon logo in `frontend/public/icon.svg`:

- `icon-192.png` and `icon-512.png` — standard application icons.
- `icon-maskable-192.png` and `icon-maskable-512.png` — maskable icons with safe-zone padding.
- `apple-touch-icon.png` — 180 × 180 Apple touch icon.

### Offline and update behavior

`frontend/public/service-worker.js` precaches only the static offline page and app icons. It uses network-first behavior for page navigations and eligible same-origin static build assets, falling back to the offline page for failed navigations and to a previously cached static asset when its network request fails. It never caches HTML pages, API responses, `_next/data`, or document files (including PDF/PowerPoint); other dynamic and external requests remain network-only. The offline page explains that live portfolio content is unavailable without a connection.

The worker's `my-professional-portfolio-*` cache names are versioned in `service-worker.js`. A new worker waits while an older one controls the page; the in-app **Refresh to update** action activates it and reloads the page. Activation removes only obsolete caches owned by this portfolio, not unrelated origin caches or browser/user data. A failed worker install leaves the current active worker in place. The service worker script and manifest are configured to revalidate so deployments and update checks see new versions.

### PWA verification

Local verification: `npx tsc --noEmit` passed. Browser smoke tests confirmed the manifest and active service worker, the offline fallback, user-confirmed service-worker activation with page reload, install-guide layout at a 375 px viewport, and hidden installation controls in simulated standalone mode. Direct HTTP checks confirmed the manifest MIME type and service-worker revalidation headers. The production build compiled and passed its type check but did not complete page-data collection: Next.js could not find the generated `/cheatsheet` route module (`page.js`), including when built to an isolated output directory.

On 2026-12-28, the live Appwrite source was imported into Turso and verified without modifying Appwrite. The migration report is stored under ignored `backend/migration-reports/`; source and destination counts match (posts 9, labs 6, projects 4, contacts 1, videos 1, documents 0), all 21 source IDs are present, and the field-level comparison found no mismatches. Production traffic has not been switched; keep Appwrite available for rollback until deployment is verified. The frontend production build remains blocked on this Windows workspace: the operating system denies access when Next.js emits the `/cheatsheet` server module under `frontend/.next`. The source route exists; resolve the local filesystem or endpoint-protection restriction and rerun the build. Windows Chrome/Edge and Android Chrome/standalone installation, native install prompts, deep-link/back-navigation, and live Cloudinary document delivery still require verification on the target browsers/devices before release.
