# Appwrite-to-Turso migration: architecture and status

This document records the original Appwrite inventory and the completed
migration. On 2026-12-28, live Appwrite data was imported and verified in
Turso. The Appwrite source was not modified and no production traffic cutover
was performed. Appwrite credentials, SDK usage, and migration code have since
been removed from the application; keep the original project/database
available as a backup.

## Application components and services

| Area | Current implementation | Data/service responsibilities |
| --- | --- | --- |
| Public portfolio | Next.js 14 App Router, React, Redux Toolkit, Axios (`frontend/`) | Displays portfolio content and calls the Express API. It has no database credentials or Appwrite SDK. In Docker, same-origin `/api` requests are proxied to the API service. |
| API | Node.js 20, Express 4 (`backend/`) | Uses the server-side `@libsql/client` for Turso CRUD, SQL migrations, Cloudinary uploads/document delivery, presentation conversion, and contact email. No Appwrite SDK or runtime configuration remains. |
| Content updater/CMS | Separate Next.js 16 app (`updater/`) | Edits posts, labs, projects, videos, contacts, and documents through the Express API. It uses `BACKEND_API_URL` for the server-side API proxy, with `NEXT_PUBLIC_API_URL` as a compatibility fallback. It is not an application release/update distributor. |
| Primary database | Turso/libSQL | Stores portfolio content and document metadata/Cloudinary URLs and public IDs. Versioned SQL migrations are in `backend/migrations/`. The configured remote database was verified. |
| Legacy source database | Appwrite Database, no longer configured in the application | Live inspection found six collections: the five defined by the original setup code plus `documents`. Retain Appwrite as a backup. No separate Appwrite Authentication, Storage, Functions, or Realtime integration was found. |
| Object storage | Cloudinary | Stores images, videos, Markdown write-ups, uploaded documents, and generated presentation PDF previews. Turso stores file URLs and metadata, not document binaries. |
| Contact email | Resend | Sends contact-form messages to the configured `EMAIL_USER`. `nodemailer` is also in the backend dependencies, but no active use was found. |
| Presentation conversion | LibreOffice `soffice` | Converts `.ppt`/`.pptx` files to PDF on the backend. The current implementation uses a temporary directory and timeout, not an OS/container sandbox dedicated to conversion. |
| PWA | Existing custom manifest/service worker in `frontend/public/` and install/update UI in `frontend/components/PWA/` | Provides standalone installation and an offline page. The worker does not cache API responses or uploaded documents. Preserve this implementation during the database migration. |

`backend/data/*.json` files are mounted into the API container, but no application
code references those files. They appear to be legacy/sample data rather than
the active content database.

## Appwrite database inventory

The removed `backend/src/models/setupCollections.js` defined five collections.
A read-only live schema enumeration also found `writeUpPreview` attributes and
a `documents` collection not declared in that setup. Live Appwrite system
metadata (`$id`, `$createdAt`, `$updatedAt`, and `$permissions`) is returned
with documents.

| Collection | Custom attributes | Constraints/notes |
| --- | --- | --- |
| `posts` | `title`, `slug`, `date`, `content`, `writeUp`, `writeUpPreview`, `excerpt`, `wordCount`, `readTime`, `tags`, `published`, `coverImage` | Original setup declared `slug` as an array; live schema reports a string. The importer accepts either shape. |
| `labs` | `title`, `slug`, `date`, `content`, `writeUp`, `writeUpPreview`, `difficulty`, `platform`, `tags`, `published`, `coverImage` | No live Appwrite index was reported for `slug`; no duplicate slug values were found. |
| `projects` | `title`, `description`, `writeUp`, `writeUpPreview`, `githubLink`, `liveLink`, `technologies`, `date`, `coverImage` | No unique business key is declared. |
| `contacts` | `name`, `email`, `message`, `date`, `read` | Contains personal/contact data; `read` defaults to false. |
| `videos` | `title`, `slug`, `description`, `cloudinaryUrl`, `cloudinaryPublicId`, `duration`, `thumbnailUrl`, `tags`, `date`, `published` | Live `duration` is a double; the fractional value is preserved as SQLite `REAL`. No duplicate slug values were found. Video bytes are in Cloudinary. |
| `documents` | `title`, `originalName`, `extension`, `mimeType`, `size`, `url`, `publicId`, `previewUrl`, `previewPublicId`, `description`, `uploadedAt`, `modifiedAt` | Found in live Appwrite although absent from the original setup script. The collection contained zero records at migration time. |

Live schema enumeration reported no Appwrite indexes or foreign-key
relationships. The original setup attempted unique slug attributes for labs
and videos, and the Turso schema retains those constraints; the live source
records had no duplicate slugs. Tags/technologies are arrays (sometimes
serialized as JSON text). Documents are not linked to posts/labs/projects by
ID; write-ups are referenced by URL. No custom owner, user, or role attributes
were found.
At the original inspection there was no export/import migration script; the
`/api/migrate` routes only filled missing sample cover-image URLs. Those
sample routes and the temporary importer have been removed after successful
migration and verification.

## API contract and authorization

All routes below are mounted under `/api` by `backend/src/app.js`.

| Routes | Current behavior |
| --- | --- |
| `/posts`, `/labs`, `/projects`, `/videos` | Turso-backed list, read, create, update, and delete operations. Posts, labs, and videos return published records by default; `?all=true` includes drafts. Projects have no published flag and are listed as public content. |
| `/contacts` | Public contact submission, list, mark-read, and delete operations. |
| `/stats` | Returns counts for posts, labs, projects, videos, and contacts from Turso. |
| `/upload/image`, `/upload/video`, `/upload/markdown`, `/upload/writeup` | Uploads assets to Cloudinary and returns URLs/public IDs. Write-up URLs are stored on content records, not as file bytes in Turso. |
| `/upload/documents` | Stores document metadata/URLs in Turso; originals and converted presentation PDFs are Cloudinary assets. Supports list, upload, update, delivery, and delete. |
| `/migrate/*` | Removed; no migration route or Appwrite importer is present in the application. |

The public frontend and updater call the REST API. The frontend uses published
list endpoints and does not request `?all=true`; the updater requests
`?all=true` when it needs drafts. API responses preserve `$id` alongside `id`
for compatibility. Direct reads by record ID are still public and may return
drafts.

By explicit request, there is no application authentication or server-side
session management. The existing frontend access gate is client-side only.
Content mutations, uploads, contact-message listing/deletion, document
management, and draft reads are publicly reachable. `CORS_ORIGIN` limits
browser origins but is not authorization and does not prevent direct API
requests. Do not treat drafts, contact messages, or uploaded documents as
private; use host/network access controls if the public API exposure is not
acceptable.

No Appwrite credentials are retained in application configuration. No
application-level Appwrite collection permissions, role assignments, or
ownership relationships were found in the inspected code. Legacy permission
metadata was preserved for migration reporting; the public API does not enforce
those legacy permissions.

## Upload and document lifecycle

- The updater performs client-side extension/size checks, drag/drop, progress
  reporting, and cancellation; the backend validates MIME type and signatures
  and enforces the configured size limit.
- Markdown write-ups use Cloudinary raw storage and return a URL/public ID.
  The post/lab/project record stores the write-up URL.
- Managed document metadata, Cloudinary URLs, and original/preview public IDs
  are stored in Turso; original files and generated PDF previews remain
  Cloudinary raw assets. The database never stores file contents. Deletion
  removes Cloudinary assets before deleting metadata, so those operations are
  not atomic.
- Videos and images are also stored in Cloudinary, with metadata/URLs in Turso.
- No Appwrite Storage bucket or file bytes were found. The lowest-risk storage
  migration is to retain Cloudinary and migrate metadata/URLs/public IDs; no
  Cloudinary assets were copied, renamed, or deleted.

## Environment and deployment inventory

Only variable names are listed; do not commit actual values.

- Backend runtime variables: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`,
  `CLOUDINARY_CLOUD_NAME`,
  `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `EMAIL_USER`,
  `DOCUMENT_MAX_FILE_SIZE_MB`, `LIBREOFFICE_PATH`, `PORT`, `NODE_ENV`,
  `CORS_ORIGIN`.
- No Appwrite environment variables or credentials are required or retained.
- Frontend server configuration: `BACKEND_API_URL` for the same-origin API
  proxy, with `NEXT_PUBLIC_API_URL` as a compatibility fallback. Public
  profile/branding values include `NEXT_PUBLIC_AUTHOR_NAME`, `NEXT_PUBLIC_AUTHOR_HANDLE`,
  `NEXT_PUBLIC_AUTHOR_HEADLINE`, `NEXT_PUBLIC_AUTHOR_TITLE`,
  `NEXT_PUBLIC_AUTHOR_BIO`, `NEXT_PUBLIC_LOCATION`,
  `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_GITHUB_URL`,
  `NEXT_PUBLIC_LINKEDIN_URL`, `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_SECTOR`,
  `NEXT_PUBLIC_CLEARANCE_LEVEL`). `BACKEND_API_URL` configures the optional
  server-side `/api` rewrite; Docker Compose uses the internal API service URL.
- Updater configuration: `BACKEND_API_URL` (with `NEXT_PUBLIC_API_URL` as a
  compatibility fallback) and
  `NEXT_PUBLIC_DOCUMENT_MAX_FILE_SIZE_MB`.
- Turso variable names are present in `backend/.env.example`; configured
  values remain in ignored local environment files. The live connection and
  database schema have been verified. Turso credentials must not be exposed to
  frontend bundles.
- The GitHub workflow builds/scans the frontend and backend, publishes images
  to GHCR, and deploys the public frontend to Vercel using
  `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. Turso and backend
  storage/email credentials must be provisioned in the backend deployment
  environment; they are not added to the frontend bundle or GitHub workflow.
- `docker-compose.yml` runs the backend and frontend locally. The API is
  configured on port 4000 in Compose, and frontend `/api` requests are proxied
  to it. The updater is a separately deployed Next.js service.

## Migration constraints and verification status

1. The live Appwrite schema was enumerated. It contains six collections,
   including `documents`, and differs from the original setup for `posts.slug`
   and `videos.duration`; those live fields were mapped during the completed
   import.
2. The versioned SQLite-compatible Turso migrations and temporary paginated
   importer were used for the import. The importer preserved source
   IDs/timestamps/permission metadata, skipped duplicate IDs, and reported
   unsupported fields rather than silently discarding them. The importer and
   Appwrite configuration were removed after verification.
3. Migration report `backend/migration-reports/appwrite-to-turso-2026-12-28T07-37-27.738Z.json` records posts 9/9, labs 6/6, projects 4/4, contacts 1/1, videos 1/1, and documents 0/0. One contact was skipped on rerun because it had already been imported; all 21 source IDs are present, there are no invalid/failed records, and `PRAGMA foreign_key_check` reports zero violations. A separate field-level comparison found zero mismatched records or fields.
4. Live Turso counts match source counts. Transactional CRUD/search and read-only API smoke tests passed. No production deployment or traffic cutover was performed. Keep Appwrite available for rollback until production verification.

The backend Node test suite covers in-memory SQL migrations, content and
document repository behavior, Cloudinary URL parsing, and upload validation.
Live Turso/Appwrite counts, field parity, API reads, and transactional
CRUD/search were checked during migration. Native Windows/Android installation
checks remain device tests.

## Migration implementation and access policy

The selected direction is to keep the current Express API and frontend/CMS
split, not introduce another application:

- Use the official `@libsql/client` against Turso, with one backend-only
  connection module and versioned SQL migrations. Keep values parameterized;
  each content record and its ordered array fields are stored in one SQL row.
- Active API reads and writes use Turso; no Appwrite SDK remains in the project.
- Keep Cloudinary as the object store. Turso stores document metadata,
  Cloudinary URLs and public IDs, never binary document contents. New document
  uploads are public by default per the updated product decision. Existing
  Cloudinary objects are not moved or deleted during database migration.
- Preserve the current REST response shape during cutover (including `$id`
  aliases used by the CMS) so the portfolio's Redux/Markdown/PDF/PowerPoint
  views do not need an unrelated redesign. Posts, labs, and videos are
  published-filtered in public lists; the updater uses `?all=true` to retrieve
  drafts. Projects have no published flag. The public frontend does not request
  drafts, though direct record-ID reads remain public.
- Model records as independent tables because the inspected collections have
  no content-to-content foreign keys. Store ordered tags/technologies as
  validated JSON text because the current API treats them as arrays and does
  not query by individual array members. Preserve Appwrite IDs and custom
  dates; map `$createdAt`/`$updatedAt`; retain source permission metadata for
  migration reporting if present. Uploaded documents are public and managed by
  the updater.
- The temporary read-only Appwrite importer enumerated the live collection
  schema, paged every collection, and inserted/skipped records by preserved ID.
  It reported per-collection counts and field errors, checked foreign-key
  integrity, and never updated or deleted Appwrite records. It was removed
  after destination data and API behavior were verified.

By explicit request, no application authentication is being added. The updater
and its API mutations remain publicly reachable; CORS only controls browser
origins and does not prevent direct API requests. Anyone who can reach the API
can read contact messages and drafts, change or delete content, upload/delete
assets, and edit document metadata. Use hosting/network access controls if
that exposure is not acceptable. The updater edits site content; the frontend
only displays it.
