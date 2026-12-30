import {
  createDiscipline,
  createSection,
  deleteDiscipline,
  deleteSection,
  getCheatsheetDocumentBySectionId,
  getDisciplineBySlug,
  listDisciplines,
  listPublicSections,
  reorderSections,
  searchCheatsheets,
  updateDiscipline,
  updateSection,
} from "../db/cheatsheetRepository.js";
import {
  syncCheatsheetMarkdown,
  syncUploadedCheatsheetMarkdown,
} from "../services/cheatsheetMarkdownSync.js";
import { respondWithApiError } from "../utils/apiError.js";

const markdownContentCache = new Map();
const markdownCacheTtlMs = 5 * 60 * 1000;
const maxMarkdownResponseBytes = 10 * 1024 * 1024;

function respondError(res, error, operation) {
  if (error?.code === "CHEATSHEET_DOCUMENT_UNAVAILABLE") {
    return res.status(503).json({
      error: "A published Markdown document is temporarily unavailable.",
    });
  }
  if (error?.code === "CHEATSHEET_HAS_SECTIONS") {
    return res.status(409).json({ error: error.message });
  }
  if (error?.code === "CHEATSHEET_LAST_PUBLISHED_SECTION") {
    return res.status(409).json({ error: error.message });
  }
  const code = error?.code || error?.cause?.code;
  if (typeof code === "string" && code.startsWith("SQLITE_CONSTRAINT")) {
    return res.status(409).json({ error: "The change conflicts with existing cheatsheet content." });
  }
  return respondWithApiError(res, error, operation);
}

async function loadCloudinaryMarkdown(url) {
  const cached = markdownContentCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.content;
  if (cached) markdownContentCache.delete(url);

  try {
    const { parseCloudinaryRawUrl } = await import("../utils/cloudinaryDocumentUrl.js");
    const asset = parseCloudinaryRawUrl(url);
    if (asset.deliveryType !== "upload" || asset.extension !== "md") {
      throw new TypeError("Published document must be a public raw Markdown asset.");
    }

    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error(`Cloudinary returned HTTP ${response.status}.`);
    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxMarkdownResponseBytes) {
      throw new Error("Published Markdown document exceeds the response size limit.");
    }
    const contentType = response.headers.get("content-type")?.split(";")[0].trim();
    if (
      contentType &&
      !["text/plain", "text/markdown", "application/octet-stream", "application/x-markdown"].includes(
        contentType,
      )
    ) {
      throw new Error("Published asset is not delivered as a Markdown-compatible file.");
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Published Markdown response has no readable body.");
    const chunks = [];
    let responseBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      responseBytes += value.byteLength;
      if (responseBytes > maxMarkdownResponseBytes) {
        await reader.cancel();
        throw new Error("Published Markdown document exceeds the response size limit.");
      }
      chunks.push(Buffer.from(value));
    }
    const bytes = Buffer.concat(chunks, responseBytes);
    const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const content = source.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "").trim();
    if (!content) throw new Error("Published Markdown document has no content.");

    if (markdownContentCache.size >= 256) {
      const oldestKey = markdownContentCache.keys().next().value;
      if (oldestKey) markdownContentCache.delete(oldestKey);
    }
    markdownContentCache.set(url, {
      content,
      expiresAt: Date.now() + markdownCacheTtlMs,
    });
    return content;
  } catch (cause) {
    const error = new Error("Unable to retrieve a published Markdown document.", { cause });
    error.code = "CHEATSHEET_DOCUMENT_UNAVAILABLE";
    throw error;
  }
}

export async function listPublicDisciplines(_req, res) {
  try {
    return res.json(await listDisciplines());
  } catch (error) {
    return respondError(res, error, "retrieve cheatsheet disciplines");
  }
}

export async function getPublicDiscipline(req, res) {
  try {
    const discipline = await getDisciplineBySlug(req.params.slug);
    if (!discipline) return res.status(404).json({ error: "Discipline not found." });
    const sections = await Promise.all(
      discipline.sections.map(async (section) => {
        const document = await getCheatsheetDocumentBySectionId(section.id);
        if (!document) return section;
        if (
          document.status !== "uploaded" ||
          !document.is_published ||
          !document.cloudinary_url
        ) {
          const error = new Error("Published Markdown document is not ready.");
          error.code = "CHEATSHEET_DOCUMENT_UNAVAILABLE";
          throw error;
        }
        return {
          ...section,
          content: await loadCloudinaryMarkdown(document.cloudinary_url),
        };
      }),
    );
    return res.json({ ...discipline, sections });
  } catch (error) {
    return respondError(res, error, "retrieve cheatsheet discipline");
  }
}

export async function searchPublicContent(req, res) {
  try {
    const results = await searchCheatsheets(req.query.q || "");
    return res.json({ results });
  } catch (error) {
    return respondError(res, error, "search cheatsheets");
  }
}

export async function listPublicSectionsPage(req, res) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);
    const kind = typeof req.query.kind === "string" ? req.query.kind : "";
    return res.json(await listPublicSections({ kind, page, limit }));
  } catch (error) {
    return respondError(res, error, "retrieve cheatsheet entries");
  }
}

export async function listAdminDisciplines(_req, res) {
  try {
    return res.json(await listDisciplines({ includeDrafts: true }));
  } catch (error) {
    return respondError(res, error, "retrieve administrator cheatsheet disciplines");
  }
}

export async function getAdminDiscipline(req, res) {
  try {
    const discipline = await getDisciplineBySlug(req.params.slug, { includeDrafts: true });
    if (!discipline) return res.status(404).json({ error: "Discipline not found." });
    return res.json(discipline);
  } catch (error) {
    return respondError(res, error, "retrieve administrator cheatsheet discipline");
  }
}

export async function createAdminDiscipline(req, res) {
  try {
    return res.status(201).json(await createDiscipline(req.body));
  } catch (error) {
    return respondError(res, error, "create cheatsheet discipline");
  }
}

export async function updateAdminDiscipline(req, res) {
  try {
    const discipline = await updateDiscipline(req.params.id, req.body);
    if (!discipline) return res.status(404).json({ error: "Discipline not found." });
    return res.json(discipline);
  } catch (error) {
    return respondError(res, error, "update cheatsheet discipline");
  }
}

export async function deleteAdminDiscipline(req, res) {
  try {
    const deleted = await deleteDiscipline(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Discipline not found." });
    return res.status(204).end();
  } catch (error) {
    return respondError(res, error, "delete cheatsheet discipline");
  }
}

export async function createAdminSection(req, res) {
  try {
    const section = await createSection(req.body);
    if (!section) return res.status(404).json({ error: "Discipline not found." });
    return res.status(201).json(section);
  } catch (error) {
    return respondError(res, error, "create cheatsheet subsection");
  }
}

export async function updateAdminSection(req, res) {
  try {
    const section = await updateSection(req.params.id, req.body);
    if (!section) return res.status(404).json({ error: "Subsection not found." });
    return res.json(section);
  } catch (error) {
    return respondError(res, error, "update cheatsheet subsection");
  }
}

export async function deleteAdminSection(req, res) {
  try {
    const deleted = await deleteSection(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Subsection not found." });
    return res.status(204).end();
  } catch (error) {
    return respondError(res, error, "delete cheatsheet subsection");
  }
}

export async function reorderAdminSections(req, res) {
  try {
    const { disciplineId, orderedIds } = req.body ?? {};
    if (typeof disciplineId !== "string" || !Array.isArray(orderedIds)) {
      throw new TypeError("disciplineId and orderedIds are required.");
    }
    const discipline = await reorderSections(disciplineId, orderedIds);
    if (!discipline) return res.status(404).json({ error: "Discipline not found." });
    return res.json(discipline);
  } catch (error) {
    return respondError(res, error, "reorder cheatsheet subsections");
  }
}

export async function syncAdminMarkdown(req, res) {
  const {
    dryRun = true,
    confirmation,
    allowExistingUpdates = false,
  } = req.body ?? {};
  if (typeof dryRun !== "boolean") {
    return res.status(400).json({ error: "dryRun must be a boolean." });
  }
  if (typeof allowExistingUpdates !== "boolean") {
    return res.status(400).json({ error: "allowExistingUpdates must be a boolean." });
  }
  const expectedConfirmation = allowExistingUpdates ? "SYNC_AND_UPDATE" : "SYNC";
  if (!dryRun && confirmation !== expectedConfirmation) {
    return res.status(400).json({
      error: `Set confirmation to "${expectedConfirmation}" to upload Markdown documents.`,
    });
  }
  try {
    const report = await syncCheatsheetMarkdown({
      dryRun,
      allowExistingUpdates,
    });
    return res.status(report.failed ? 207 : 200).json(report);
  } catch (error) {
    return respondError(res, error, "synchronize cheatsheet Markdown");
  }
}

export async function uploadAdminMarkdown(req, res) {
  const {
    discipline,
    subdiscipline,
    title,
    description,
    category,
    difficulty,
    tags: tagsValue,
    published: publishedValue,
    updateExisting: updateExistingValue = "false",
    dryRun: dryRunValue = "true",
    confirmation,
  } = req.body ?? {};
  if (!req.file) {
    return res.status(400).json({ error: "Select a Markdown file to upload." });
  }
  if (
    typeof discipline !== "string" ||
    typeof subdiscipline !== "string" ||
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof category !== "string" ||
    typeof difficulty !== "string"
  ) {
    return res.status(400).json({ error: "Complete the Markdown file metadata." });
  }
  if (dryRunValue !== "true" && dryRunValue !== "false") {
    return res.status(400).json({ error: "dryRun must be true or false." });
  }
  if (publishedValue !== "true" && publishedValue !== "false") {
    return res.status(400).json({ error: "Select whether this file should be published." });
  }
  if (updateExistingValue !== "true" && updateExistingValue !== "false") {
    return res.status(400).json({ error: "updateExisting must be true or false." });
  }
  let tags;
  try {
    tags = JSON.parse(tagsValue ?? "[]");
  } catch {
    return res.status(400).json({ error: "Tags must be a valid list." });
  }
  const dryRun = dryRunValue === "true";
  if (!dryRun && confirmation !== "SYNC") {
    return res.status(400).json({
      error: 'Set confirmation to "SYNC" to upload the Markdown file.',
    });
  }

  try {
    const report = await syncUploadedCheatsheetMarkdown({
      content: req.file.buffer,
      fileName: req.file.originalname,
      metadata: {
        discipline,
        subdiscipline,
        title,
        description,
        category,
        difficulty,
        tags,
        published: publishedValue === "true",
      },
      updateExisting: updateExistingValue === "true",
      dryRun,
    });
    return res.status(report.failed ? 207 : 200).json(report);
  } catch (error) {
    return respondError(res, error, "upload cheatsheet Markdown");
  }
}
