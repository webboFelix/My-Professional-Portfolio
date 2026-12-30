import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabaseClient } from "../db/client.js";
import { getSecret } from "../config/secrets.js";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
const defaultContentRoot = path.join(repositoryRoot, "content", "cheatsheets");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowedCategories = new Set([
  "topic",
  "command",
  "configuration",
  "procedure",
  "tool",
  "tutorial",
  "learning_path",
  "overview",
]);
const maxMarkdownBytes = 10 * 1024 * 1024;
const maxMarkdownFiles = 2000;

function parseYamlScalar(value, field) {
  const text = value.trim();
  if (text.startsWith('"')) {
    try {
      return JSON.parse(text);
    } catch {
      throw new TypeError(`Invalid quoted frontmatter value for ${field}.`);
    }
  }
  if (text === "[]") return [];
  return text;
}

export function parseMarkdownDocument(source, relativePath) {
  if (Buffer.byteLength(source, "utf8") > maxMarkdownBytes) {
    throw new TypeError("Markdown document exceeds the 10 MiB limit.");
  }

  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new TypeError("Markdown document must start with YAML frontmatter.");

  const metadata = {};
  let activeArray = null;
  for (const line of match[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.+)\s*$/);
    if (item && activeArray) {
      metadata[activeArray].push(parseYamlScalar(item[1], activeArray));
      continue;
    }
    if (/^\s+\[\]\s*$/.test(line) && activeArray) {
      activeArray = null;
      continue;
    }

    const field = line.match(/^([a-z_]+):(?:\s*(.*))?$/);
    if (!field) throw new TypeError("Markdown frontmatter contains an unsupported line.");
    const [, name, rawValue = ""] = field;
    if (Object.hasOwn(metadata, name)) {
      throw new TypeError(`Duplicate frontmatter field: ${name}.`);
    }
    if (rawValue.trim()) {
      metadata[name] = parseYamlScalar(rawValue, name);
      activeArray = null;
    } else {
      metadata[name] = [];
      activeArray = name;
    }
  }

  const requiredTextFields = [
    "title",
    "slug",
    "discipline",
    "category",
    "description",
    "difficulty",
    "version",
    "status",
    "updated_at",
  ];
  for (const field of requiredTextFields) {
    if (typeof metadata[field] !== "string" || !metadata[field].trim()) {
      throw new TypeError(`Frontmatter field "${field}" is required.`);
    }
  }
  for (const field of ["slug", "discipline"]) {
    if (!slugPattern.test(metadata[field])) {
      throw new TypeError(`Frontmatter field "${field}" must be a URL-safe slug.`);
    }
  }
  if (!allowedCategories.has(metadata.category)) {
    throw new TypeError("Frontmatter category is not supported.");
  }
  if (!["published", "draft"].includes(metadata.status)) {
    throw new TypeError("Frontmatter status must be published or draft.");
  }
  const updatedAt = new Date(`${metadata.updated_at}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(metadata.updated_at) ||
    Number.isNaN(updatedAt.valueOf()) ||
    updatedAt.toISOString().slice(0, 10) !== metadata.updated_at
  ) {
    throw new TypeError("Frontmatter updated_at must use YYYY-MM-DD.");
  }
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(metadata.version)) {
    throw new TypeError("Frontmatter version must be a numeric dotted version.");
  }
  for (const field of ["platforms", "tags"]) {
    if (
      !Array.isArray(metadata[field]) ||
      !metadata[field].every((item) => typeof item === "string" && item.trim())
    ) {
      throw new TypeError(`Frontmatter field "${field}" must be a list of strings.`);
    }
  }

  const segments = relativePath.split(/[\\/]/).filter(Boolean);
  const fileName = segments.at(-1) || "";
  const fileSlug = fileName.replace(/\.md$/i, "");
  if (
    !fileName.toLowerCase().endsWith(".md") ||
    metadata.discipline !== segments[0] ||
    metadata.slug !== fileSlug
  ) {
    throw new TypeError("Frontmatter discipline and slug must match the Markdown path.");
  }

  const body = source.slice(match[0].length).trim();
  if (!body) throw new TypeError("Markdown document body cannot be empty.");

  return {
    metadata,
    body,
    hash: createHash("sha256").update(source, "utf8").digest("hex"),
    fileSize: Buffer.byteLength(source, "utf8"),
    relativePath: segments.join("/"),
  };
}

function parseUploadedMarkdown(content, fileName, metadata) {
  if (!Buffer.isBuffer(content) || content.length === 0) {
    throw new TypeError("A non-empty Markdown file is required.");
  }
  if (content.length > maxMarkdownBytes) {
    throw new TypeError("Markdown document exceeds the 10 MiB limit.");
  }
  if (
    typeof fileName !== "string" ||
    !fileName ||
    fileName.includes("/") ||
    fileName.includes("\\") ||
    !fileName.toLowerCase().endsWith(".md")
  ) {
    throw new TypeError("Upload a single Markdown file with a .md extension.");
  }
  const {
    discipline,
    subdiscipline,
    title,
    description,
    category,
    difficulty,
    tags,
    published,
  } = metadata ?? {};
  if (typeof discipline !== "string" || !slugPattern.test(discipline)) {
    throw new TypeError("A valid discipline slug is required.");
  }
  if (typeof subdiscipline !== "string" || !subdiscipline.trim()) {
    throw new TypeError("A subdiscipline is required.");
  }
  if (subdiscipline.trim().length > 120) {
    throw new TypeError("Subdiscipline must be no longer than 120 characters.");
  }
  if (typeof title !== "string" || !title.trim()) {
    throw new TypeError("A title is required.");
  }
  if (title.trim().length > 160) {
    throw new TypeError("Title must be no longer than 160 characters.");
  }
  if (typeof description !== "string" || !description.trim()) {
    throw new TypeError("A description is required.");
  }
  if (description.trim().length > 600) {
    throw new TypeError("Description must be no longer than 600 characters.");
  }
  if (!allowedCategories.has(category) || category === "overview") {
    throw new TypeError("A supported content category is required.");
  }
  if (!["Beginner", "Intermediate", "Advanced"].includes(difficulty)) {
    throw new TypeError("Difficulty must be Beginner, Intermediate, or Advanced.");
  }
  if (
    !Array.isArray(tags) ||
    tags.length > 40 ||
    !tags.every(
      (tag) => typeof tag === "string" && tag.trim() && tag.length <= 240,
    )
  ) {
    throw new TypeError("Tags must be a list of at most 40 non-empty strings.");
  }
  if (typeof published !== "boolean") {
    throw new TypeError("Publish status must be selected.");
  }

  const filenameSlug = fileName.slice(0, -3);
  if (!slugPattern.test(filenameSlug)) {
    throw new TypeError("The Markdown filename must use a lowercase URL-safe slug.");
  }
  const markdownBody = new TextDecoder("utf-8", { fatal: true })
    .decode(content)
    .replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "")
    .trim();
  if (!markdownBody) throw new TypeError("Markdown document body cannot be empty.");
  if (published && markdownBody.length < 80) {
    throw new TypeError("Published Markdown needs at least 80 characters of documentation.");
  }

  const frontmatter = [
    `title: ${JSON.stringify(title.trim())}`,
    `slug: ${JSON.stringify(filenameSlug)}`,
    `discipline: ${JSON.stringify(discipline)}`,
    `category: ${JSON.stringify(category)}`,
    `description: ${JSON.stringify(description.trim())}`,
    `difficulty: ${JSON.stringify(difficulty)}`,
    `platforms:`,
    `  - ${JSON.stringify(subdiscipline.trim())}`,
    `tags:`,
    ...(tags.length
      ? [...new Set(tags.map((tag) => tag.trim()))].map((tag) => `  - ${JSON.stringify(tag)}`)
      : [`  []`]),
    `version: "1.0.0"`,
    `status: "${published ? "published" : "draft"}"`,
    `updated_at: "${new Date().toISOString().slice(0, 10)}"`,
  ].join("\n");
  const source = `---\n${frontmatter}\n---\n${markdownBody}`;
  const relativePath = path.posix.join(discipline, fileName);
  const parsed = parseMarkdownDocument(source, relativePath);
  return {
    ...parsed,
    fileSize: content.length,
    sourceContent: Buffer.from(content),
    markdownPath: path.posix.join("content", "cheatsheets", discipline, fileName),
  };
}

function parseStoredStringArray(value, field) {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(`Stored cheatsheet ${field} is not valid JSON.`);
  }
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
    throw new Error(`Stored cheatsheet ${field} must be a string array.`);
  }
  return parsed;
}

async function collectMarkdownFiles(root, directory = root, files = []) {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new TypeError(`Symbolic links are not allowed in the content directory: ${entry.name}`);
    }
    if (entry.isDirectory()) {
      await collectMarkdownFiles(root, fullPath, files);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      const relativePath = path.relative(root, fullPath);
      const fileStat = await stat(fullPath);
      if (fileStat.size > maxMarkdownBytes) {
        throw new TypeError(`Markdown document exceeds the 2 MiB limit: ${entry.name}`);
      }
      const bytes = await readFile(fullPath);
      const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      files.push({
        ...parseMarkdownDocument(source, relativePath),
        sourcePath: fullPath,
        markdownPath: path.relative(repositoryRoot, fullPath).split(path.sep).join("/"),
      });
      if (files.length > maxMarkdownFiles) {
        throw new TypeError(`Content directory exceeds the ${maxMarkdownFiles} Markdown file limit.`);
      }
    }
  }
  return files;
}

function normalizeVersion(version) {
  const parts = version.split(".").map(Number);
  while (parts.length < 3) parts.push(0);
  return parts;
}

function formatVersion(parts) {
  return parts.join(".");
}

function compareVersions(left, right) {
  const leftParts = normalizeVersion(left);
  const rightParts = normalizeVersion(right);
  for (let index = 0; index < 3; index += 1) {
    if (leftParts[index] !== rightParts[index]) {
      return leftParts[index] - rightParts[index];
    }
  }
  return 0;
}

function nextVersion(currentVersion, requestedVersion) {
  if (!currentVersion) return formatVersion(normalizeVersion(requestedVersion));
  if (compareVersions(requestedVersion, currentVersion) > 0) {
    return formatVersion(normalizeVersion(requestedVersion));
  }
  const parts = normalizeVersion(currentVersion);
  parts[2] += 1;
  return formatVersion(parts);
}

function statement(sql, args = []) {
  return { sql, args };
}

async function uploadRawMarkdown(cloudinary, content, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        type: "upload",
        public_id: options.publicId,
        filename_override: options.fileName,
        unique_filename: false,
        overwrite: true,
        invalidate: true,
        context: `sha256=${options.hash}|version=${options.version}`,
      },
      (error, result) => {
        if (error) {
          reject(new Error("Cloudinary raw upload failed."));
          return;
        }
        resolve(result);
      },
    );
    stream.end(content);
  });
}

function validateUploadResult(result, expectedPublicId, cloudName) {
  if (
    !result ||
    typeof result.secure_url !== "string" ||
    typeof result.public_id !== "string" ||
    ![expectedPublicId, `${expectedPublicId}.md`].includes(result.public_id)
  ) {
    throw new Error("Cloudinary did not confirm the expected raw Markdown asset.");
  }
  let url;
  try {
    url = new URL(result.secure_url);
  } catch {
    throw new Error("Cloudinary returned an invalid secure URL.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "res.cloudinary.com" ||
    url.pathname.split("/").filter(Boolean)[0] !== cloudName ||
    !url.pathname.includes("/raw/upload/")
  ) {
    throw new Error("Cloudinary returned an asset URL outside the configured account.");
  }
  return url.toString();
}

async function verifyCloudinaryAsset(url) {
  const response = await fetch(url, {
    method: "HEAD",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Cloudinary asset verification returned HTTP ${response.status}.`);
  }
}

async function loadRowsForDisciplines(client, table, columns, disciplineIds) {
  const chunks = [];
  for (let index = 0; index < disciplineIds.length; index += 500) {
    chunks.push(disciplineIds.slice(index, index + 500));
  }
  const results = await Promise.all(
    chunks.map((ids) =>
      client.execute({
        sql: `SELECT ${columns} FROM ${table} WHERE discipline_id IN (${ids.map(() => "?").join(", ")})`,
        args: ids,
      }),
    ),
  );
  return results.flatMap((result) => result.rows);
}

function documentLookupKey(disciplineId, slug) {
  return `${disciplineId}\u0000${slug}`;
}

async function storePendingDocument(client, options) {
  const { existing, documentId, disciplineId, sectionId, file, version, publicId, now } = options;
  await client.execute(statement(
    `INSERT INTO cheatsheet_documents (
      id, discipline_id, section_id, slug, title, description, markdown_path,
      cloudinary_public_id, cloudinary_url, resource_type, file_format,
      content_hash, file_size, version, pending_content_hash, pending_file_size,
      pending_version, pending_public_id, status, is_published, uploaded_at,
      last_error, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'raw', 'md', ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, NULL, ?, ?)
    ON CONFLICT(discipline_id, slug) DO UPDATE SET
      section_id = excluded.section_id,
      title = excluded.title,
      description = excluded.description,
      markdown_path = excluded.markdown_path,
      pending_content_hash = excluded.pending_content_hash,
      pending_file_size = excluded.pending_file_size,
      pending_version = excluded.pending_version,
      pending_public_id = excluded.pending_public_id,
      status = 'pending',
      last_error = NULL,
      updated_at = excluded.updated_at`,
    [
      documentId,
      disciplineId,
      sectionId,
      file.metadata.slug,
      file.metadata.title,
      file.metadata.description,
      file.markdownPath,
      existing?.cloudinary_public_id ?? null,
      existing?.cloudinary_url ?? null,
      existing?.content_hash ?? file.hash,
      existing?.file_size ?? 0,
      existing?.version ?? version,
      file.hash,
      file.fileSize,
      version,
      publicId,
      existing?.is_published ?? 0,
      existing?.uploaded_at ?? null,
      now,
      now,
    ],
  ));
}

async function markUploadFailed(client, documentId, reason, now) {
  await client.execute(statement(
    "UPDATE cheatsheet_documents SET status = 'failed', last_error = ?, updated_at = ? WHERE id = ?",
    [reason, now, documentId],
  ));
}

async function saveConfirmedDocument(client, options) {
  const {
    file,
    disciplineId,
    section,
    sectionId,
    documentId,
    publicId,
    url,
    version,
    now,
  } = options;
  const { metadata } = file;
  const published = metadata.status === "published" ? 1 : 0;
  const batch = [];
  let resolvedSectionId = sectionId || null;

  if (metadata.category === "overview" || metadata.slug === "index") {
    batch.push(statement(
      `UPDATE cheatsheet_disciplines
       SET description = ?, overview_md = ?, updated_at = ?
       WHERE id = ?`,
      [metadata.description, file.body, now, disciplineId],
    ));
  } else {
    const targetSectionId = resolvedSectionId || randomUUID();
    resolvedSectionId = targetSectionId;
    if (section) {
      batch.push(statement(
        `UPDATE cheatsheet_sections
         SET title = ?, summary = ?, kind = ?, content_md = ?, platform = ?,
             difficulty = ?, tags_json = ?, version = ?, published = ?, updated_at = ?
         WHERE id = ?`,
        [
          metadata.title,
          metadata.description,
          metadata.category,
          file.body,
          metadata.platforms.join(", "),
          metadata.difficulty,
          JSON.stringify(metadata.tags),
          version,
          published,
          now,
          targetSectionId,
        ],
      ));
    } else {
      const orderResult = await client.execute({
        sql: "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM cheatsheet_sections WHERE discipline_id = ?",
        args: [disciplineId],
      });
      batch.push(statement(
        `INSERT INTO cheatsheet_sections (
          id, discipline_id, slug, title, summary, kind, content_md, platform,
          difficulty, tags_json, related_slugs_json, sort_order, version,
          published, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?)`,
        [
          targetSectionId,
          disciplineId,
          metadata.slug,
          metadata.title,
          metadata.description,
          metadata.category === "overview" ? "topic" : metadata.category,
          file.body,
          metadata.platforms.join(", "),
          metadata.difficulty,
          JSON.stringify(metadata.tags),
          Number(orderResult.rows[0].next_order),
          version,
          published,
          now,
          now,
        ],
      ));
    }
  }

  batch.push(statement(
    `UPDATE cheatsheet_documents
     SET section_id = ?, title = ?, description = ?, markdown_path = ?,
         cloudinary_public_id = ?, cloudinary_url = ?, resource_type = 'raw',
         file_format = 'md', content_hash = ?, file_size = ?, version = ?,
         pending_content_hash = NULL, pending_file_size = NULL,
         pending_version = NULL, pending_public_id = NULL, status = 'uploaded',
         is_published = ?, uploaded_at = ?, last_error = NULL, updated_at = ?
     WHERE id = ?`,
    [
      resolvedSectionId,
      metadata.title,
      metadata.description,
      file.markdownPath,
      publicId,
      url,
      file.hash,
      file.fileSize,
      version,
      published,
      now,
      now,
      documentId,
    ],
  ));
  batch.push(statement(
    `INSERT OR IGNORE INTO cheatsheet_document_versions (
      id, document_id, version, content_hash, cloudinary_public_id,
      cloudinary_url, file_size, uploaded_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(),
      documentId,
      version,
      file.hash,
      publicId,
      url,
      file.fileSize,
      now,
      now,
    ],
  ));
  await client.batch(batch, "write");
}

function errorMessage(error) {
  return error instanceof Error ? error.message : "Unexpected synchronization failure.";
}

export async function syncCheatsheetMarkdown({
  client = getDatabaseClient(),
  contentRoot = defaultContentRoot,
  dryRun = true,
  uploadAsset,
  uploadedFile,
  allowUploadedUpdate = false,
  allowExistingUpdates = false,
  disciplineSlugs,
  cloudName = getSecret("cloudinary_cloud_name"),
  verifyAsset = verifyCloudinaryAsset,
  now = () => new Date().toISOString(),
} = {}) {
  const discoveredFiles = uploadedFile ? [uploadedFile] : await collectMarkdownFiles(contentRoot);
  const selectedDisciplines =
    disciplineSlugs === undefined ? null : new Set(disciplineSlugs);
  const files = selectedDisciplines
    ? discoveredFiles.filter((file) => selectedDisciplines.has(file.metadata.discipline))
    : discoveredFiles;
  if (selectedDisciplines && files.length !== discoveredFiles.length) {
    const found = new Set(discoveredFiles.map((file) => file.metadata.discipline));
    const missing = [...selectedDisciplines].filter((slug) => !found.has(slug));
    if (missing.length) {
      throw new TypeError(`No Markdown documents found for discipline(s): ${missing.join(", ")}.`);
    }
  }
  const report = {
    dryRun,
    discovered: files.length,
    unchanged: 0,
    wouldCreate: 0,
    wouldUpdate: 0,
    preservedExisting: 0,
    uploaded: 0,
    failed: 0,
    results: [],
  };
  const disciplineResult = await client.execute(
    "SELECT id, slug, technologies_json FROM cheatsheet_disciplines",
  );
  const disciplinesBySlug = new Map(
    disciplineResult.rows.map((row) => [row.slug, row]),
  );
  const disciplineIds = [
    ...new Set(
      files
        .map((file) => disciplinesBySlug.get(file.metadata.discipline)?.id)
        .filter((id) => id !== undefined && id !== null),
    ),
  ];
  const [documents, sections] = await Promise.all([
    loadRowsForDisciplines(client, "cheatsheet_documents", "*", disciplineIds),
    loadRowsForDisciplines(
      client,
      "cheatsheet_sections",
      "id, discipline_id, slug, content_md",
      disciplineIds,
    ),
  ]);
  const documentsByKey = new Map(
    documents.map((document) => [
      documentLookupKey(document.discipline_id, document.slug),
      document,
    ]),
  );
  const sectionsByKey = new Map(
    sections.map((section) => [
      documentLookupKey(section.discipline_id, section.slug),
      section,
    ]),
  );
  let uploader = uploadAsset;

  if (!dryRun && !uploader) {
    const { default: cloudinary } = await import("../config/cloudinary.js");
    uploader = (content, options) => uploadRawMarkdown(cloudinary, content, options);
  }

  for (const file of files) {
    const { metadata } = file;
    try {
      const disciplineRow = disciplinesBySlug.get(metadata.discipline);
      const disciplineId = disciplineRow?.id;
      if (!disciplineId) {
        throw new Error(`No published discipline matches "${metadata.discipline}".`);
      }
      if (uploadedFile) {
        const supportedSubdisciplines = parseStoredStringArray(
          disciplineRow.technologies_json,
          "technologies",
        );
        const selectedSubdiscipline = metadata.platforms[0];
        if (
          !supportedSubdisciplines.includes(selectedSubdiscipline) &&
          !(supportedSubdisciplines.length === 0 && selectedSubdiscipline === "General")
        ) {
          throw new TypeError("Select a subdiscipline listed for this discipline.");
        }
      }

      const lookupKey = documentLookupKey(disciplineId, metadata.slug);
      const existing = documentsByKey.get(lookupKey);
      const section = sectionsByKey.get(lookupKey);
      if (
        existing?.status === "uploaded" &&
        existing.content_hash === file.hash
      ) {
        report.unchanged += 1;
        report.results.push({ path: file.relativePath, status: "unchanged" });
        continue;
      }

      const sectionContentChanged =
        section && section.content_md.trim() !== file.body;
      const uploadedDocumentChanged =
        existing?.status === "uploaded" && existing.content_hash !== file.hash;
      if (
        !uploadedFile &&
        !allowExistingUpdates &&
        (sectionContentChanged || uploadedDocumentChanged)
      ) {
        report.preservedExisting += 1;
        report.results.push({
          path: file.relativePath,
          status: "preserved-existing",
          error: "Existing content differs; update permission is required to replace it.",
        });
        continue;
      }

      if (uploadedFile && !allowUploadedUpdate && (existing || section)) {
        report.failed += 1;
        report.results.push({
          path: file.relativePath,
          status: "failed",
          error: "Content already exists. Enable Update Existing to replace it.",
        });
        continue;
      }

      const samePendingContent =
        existing?.pending_content_hash === file.hash &&
        existing?.pending_version &&
        existing?.pending_public_id;
      const version = samePendingContent
        ? existing.pending_version
        : nextVersion(existing?.version, metadata.version);
      const publicId = samePendingContent
        ? existing.pending_public_id
        : `cybersecurityhub/cheatsheets/${metadata.discipline}/${metadata.slug}/v${version}`;
      const documentId = existing?.id || randomUUID();

      if (dryRun) {
        const status = existing ? "would-update" : "would-create";
        report[existing ? "wouldUpdate" : "wouldCreate"] += 1;
        report.results.push({ path: file.relativePath, status, version });
        continue;
      }

      if (!cloudName) {
        throw new Error("CLOUDINARY_CLOUD_NAME must be configured before uploading.");
      }

      const timestamp = now();
      await storePendingDocument(client, {
        existing,
        documentId,
        disciplineId,
        sectionId: section?.id || null,
        file,
        version,
        publicId,
        now: timestamp,
      });

      let uploadResult;
      try {
        const content = file.sourceContent ?? await readFile(file.sourcePath);
        uploadResult = await uploader(content, {
          publicId,
          fileName: `${metadata.slug}.md`,
          hash: file.hash,
          version,
        });
      } catch (error) {
        await markUploadFailed(client, documentId, "Cloudinary upload failed.", now());
        report.failed += 1;
        report.results.push({
          path: file.relativePath,
          status: "failed",
          error: "Cloudinary upload failed; rerun sync to retry safely.",
        });
        continue;
      }

      try {
        const url = validateUploadResult(uploadResult, publicId, cloudName);
        await verifyAsset(url);
        await saveConfirmedDocument(client, {
          file,
          disciplineId,
          section,
          sectionId: section?.id || null,
          documentId,
          publicId: uploadResult.public_id,
          url,
          version,
          now: now(),
        });
      } catch (error) {
        await markUploadFailed(
          client,
          documentId,
          "Cloudinary asset could not be confirmed in Turso.",
          now(),
        );
        report.failed += 1;
        report.results.push({
          path: file.relativePath,
          status: "failed",
          error: `Upload may exist, but Turso could not confirm it: ${errorMessage(error)}`,
        });
        continue;
      }

      report.uploaded += 1;
      report.results.push({
        path: file.relativePath,
        status: existing?.cloudinary_url ? "updated" : "uploaded",
        version,
      });
    } catch (error) {
      report.failed += 1;
      report.results.push({
        path: file.relativePath,
        status: "failed",
        error: errorMessage(error),
      });
    }
  }

  return report;
}

export async function syncUploadedCheatsheetMarkdown({
  content,
  fileName,
  metadata,
  updateExisting = false,
  ...options
} = {}) {
  const uploadedFile = parseUploadedMarkdown(content, fileName, metadata);
  return syncCheatsheetMarkdown({
    ...options,
    uploadedFile,
    allowUploadedUpdate: updateExisting,
  });
}
