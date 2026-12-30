import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "./client.js";
import iconRegistry from "../../../shared/icons/icon-registry.json" with { type: "json" };

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const sectionKinds = new Set([
  "topic",
  "command",
  "configuration",
  "procedure",
  "tool",
  "tutorial",
  "learning_path",
]);

function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object.`);
  }
}

function normalizeText(value, field, { max = 100_000, allowEmpty = true } = {}) {
  if (typeof value !== "string" || value.length > max) {
    throw new TypeError(`${field} must be text no longer than ${max} characters.`);
  }
  if (!allowEmpty && !value.trim()) {
    throw new TypeError(`${field} is required.`);
  }
  return value.trim();
}

function normalizeSlug(value) {
  const slug = normalizeText(value, "slug", { max: 100, allowEmpty: false });
  if (!slugPattern.test(slug)) {
    throw new TypeError("slug must contain lowercase letters, numbers, and hyphens.");
  }
  return slug;
}

function normalizeStringArray(value, field, maxItems = 40) {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new TypeError(`${field} must be an array of at most ${maxItems} strings.`);
  }
  if (
    !value.every(
      (item) => typeof item === "string" && item.trim().length > 0 && item.length <= 240,
    )
  ) {
    throw new TypeError(`${field} must contain non-empty strings no longer than 240 characters.`);
  }
  return [...new Set(value.map((item) => item.trim()))];
}

function normalizeTagArray(value, field) {
  return [
    ...new Set(
      normalizeStringArray(value, field).map((tag) =>
        tag.replace(/\s+/g, " ").toLowerCase(),
      ),
    ),
  ];
}

function normalizeBoolean(value, field) {
  if (typeof value !== "boolean") {
    throw new TypeError(`${field} must be a boolean.`);
  }
  return value ? 1 : 0;
}

function normalizeIcon(value) {
  const icon = normalizeText(value, "icon", { max: 40 });
  if (icon && !Object.hasOwn(iconRegistry.icons, icon)) {
    throw new TypeError("icon must be a registered icon key or empty to use the fallback.");
  }
  return icon;
}

function normalizeSortOrder(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000) {
    throw new TypeError("sortOrder must be an integer between 0 and 1000000.");
  }
  return value;
}

function parseArray(value, field) {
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

function parseResources(value) {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Stored cheatsheet resources are not valid JSON.");
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (resource) =>
        resource &&
        typeof resource.title === "string" &&
        typeof resource.url === "string" &&
        resource.url.startsWith("https://"),
    )
  ) {
    throw new Error("Stored cheatsheet resources must be HTTPS links.");
  }
  return parsed;
}

function normalizeResources(value) {
  if (!Array.isArray(value) || value.length > 40) {
    throw new TypeError("resources must be an array of at most 40 links.");
  }
  return value.map((resource, index) => {
    if (
      !resource ||
      typeof resource !== "object" ||
      typeof resource.title !== "string" ||
      typeof resource.url !== "string" ||
      resource.title.trim().length === 0 ||
      resource.title.length > 160
    ) {
      throw new TypeError(`resources[${index}] must have a title and HTTPS URL.`);
    }
    let url;
    try {
      url = new URL(resource.url);
    } catch {
      throw new TypeError(`resources[${index}].url must be a valid HTTPS URL.`);
    }
    if (url.protocol !== "https:") {
      throw new TypeError(`resources[${index}].url must use HTTPS.`);
    }
    return { title: resource.title.trim(), url: url.toString() };
  });
}

function disciplineFromRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    overview: row.overview_md,
    objectives: parseArray(row.objectives_json, "objectives"),
    prerequisites: parseArray(row.prerequisites_json, "prerequisites"),
    technologies: parseArray(row.technologies_json, "technologies"),
    resources: parseResources(row.resources_json),
    tags: parseArray(row.tags_json, "tags"),
    icon: row.icon,
    sortOrder: Number(row.sort_order),
    published: Boolean(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sectionCount: Number(row.section_count ?? 0),
    commandSectionCount: Number(row.command_section_count ?? 0),
    commandCount: Number(row.command_count ?? 0),
    toolCount: Number(row.tool_count ?? 0),
    configurationCount: Number(row.configuration_count ?? 0),
    tutorialCount: Number(row.tutorial_count ?? 0),
    guideCount: Number(row.guide_count ?? 0),
    openSourceCount: Number(row.open_source_count ?? 0),
  };
}

function sectionFromRow(row) {
  return {
    id: row.id,
    disciplineId: row.discipline_id,
    disciplineSlug: row.discipline_slug,
    disciplineTitle: row.discipline_title,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    kind: row.kind,
    content: row.content_md,
    platform: row.platform,
    difficulty: row.difficulty,
    tags: parseArray(row.tags_json, "section tags"),
    relatedSlugs: parseArray(row.related_slugs_json, "related slugs"),
    sortOrder: Number(row.sort_order),
    version: row.version,
    published: Boolean(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    commandCount: countCodeBlocks(row.content_md),
  };
}

export function countCodeBlocks(markdown) {
  if (typeof markdown !== "string") return 0;
  return (markdown.match(/^```[^`]*$/gm) ?? []).length / 2
    + (markdown.match(/^~~~[^~]*$/gm) ?? []).length / 2;
}

const disciplineCounts = `
  SELECT d.*,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND (? = 1 OR s.published = 1)) AS section_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND s.kind = 'command'
        AND (? = 1 OR s.published = 1)) AS command_section_count,
    (SELECT COALESCE(SUM(
      (length(s.content_md) - length(replace(
        s.content_md, char(96) || char(96) || char(96), ''
      ))) / 6
      + (length(s.content_md) - length(replace(s.content_md, '~~~', ''))) / 6
    ), 0) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND (? = 1 OR s.published = 1))
      AS command_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND s.kind = 'tool'
        AND (? = 1 OR s.published = 1)) AS tool_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND s.kind = 'configuration'
        AND (? = 1 OR s.published = 1)) AS configuration_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND s.kind = 'tutorial'
        AND (? = 1 OR s.published = 1)) AS tutorial_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id
        AND s.kind IN ('procedure', 'tutorial', 'learning_path')
        AND (? = 1 OR s.published = 1)) AS guide_count,
    (SELECT COUNT(*) FROM cheatsheet_sections s
      WHERE s.discipline_id = d.id AND s.kind = 'tool'
        AND (? = 1 OR s.published = 1)
        AND EXISTS (
          SELECT 1 FROM json_each(s.tags_json) AS tag
          WHERE lower(tag.value) IN ('open-source', 'open source', 'oss')
        )) AS open_source_count
  FROM cheatsheet_disciplines d
`;

export async function listDisciplines({ includeDrafts = false } = {}, client = getDatabaseClient()) {
  const flag = includeDrafts ? 1 : 0;
  const result = await client.execute({
    sql: `${disciplineCounts}
      WHERE (? = 1 OR d.published = 1)
      ORDER BY d.sort_order, d.title`,
    args: [flag, flag, flag, flag, flag, flag, flag, flag, flag],
  });
  return result.rows.map(disciplineFromRow);
}

export async function getDisciplineBySlug(
  slug,
  { includeDrafts = false } = {},
  client = getDatabaseClient(),
) {
  const flag = includeDrafts ? 1 : 0;
  const disciplineResult = await client.execute({
    sql: `${disciplineCounts}
      WHERE d.slug = ? AND (? = 1 OR d.published = 1)
      LIMIT 1`,
    args: [flag, flag, flag, flag, flag, flag, flag, flag, slug, flag],
  });
  const row = disciplineResult.rows[0];
  if (!row) return null;

  const sectionResult = await client.execute({
    sql: `SELECT s.*, d.slug AS discipline_slug, d.title AS discipline_title
      FROM cheatsheet_sections s
      JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
      WHERE s.discipline_id = ? AND (? = 1 OR s.published = 1)
      ORDER BY s.sort_order, s.title`,
    args: [row.id, flag],
  });
  return {
    ...disciplineFromRow(row),
    sections: sectionResult.rows.map(sectionFromRow),
  };
}

export async function getSectionById(
  id,
  { includeDrafts = false } = {},
  client = getDatabaseClient(),
) {
  const flag = includeDrafts ? 1 : 0;
  const result = await client.execute({
    sql: `SELECT s.*, d.slug AS discipline_slug, d.title AS discipline_title
      FROM cheatsheet_sections s
      JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
      WHERE s.id = ? AND (? = 1 OR (s.published = 1 AND d.published = 1))
      LIMIT 1`,
    args: [id, flag],
  });
  return result.rows[0] ? sectionFromRow(result.rows[0]) : null;
}

export async function getCheatsheetDocumentBySectionId(
  sectionId,
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `SELECT id, section_id, cloudinary_url, status, is_published
      FROM cheatsheet_documents
      WHERE section_id = ?
      LIMIT 1`,
    args: [sectionId],
  });
  return result.rows[0] || null;
}

export async function listPublicSections(
  { kind = "", page = 1, limit = 50 } = {},
  client = getDatabaseClient(),
) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError("page must be a positive integer.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError("limit must be an integer between 1 and 100.");
  }
  if (kind && !sectionKinds.has(kind)) {
    throw new TypeError("kind is not a supported cheatsheet content type.");
  }
  const where = kind
    ? "WHERE s.published = 1 AND d.published = 1 AND s.kind = ?"
    : "WHERE s.published = 1 AND d.published = 1";
  const filterArgs = kind ? [kind] : [];
  const offset = (page - 1) * limit;
  const [records, count] = await Promise.all([
    client.execute({
      sql: `SELECT s.id, s.discipline_id, d.slug AS discipline_slug,
          d.title AS discipline_title, s.slug, s.title, s.summary, s.kind,
          s.platform, s.difficulty, s.tags_json, s.related_slugs_json,
          s.sort_order, s.version, s.published, s.created_at, s.updated_at,
          s.content_md
        FROM cheatsheet_sections s
        JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
        ${where}
        ORDER BY s.sort_order, s.title
        LIMIT ? OFFSET ?`,
      args: [...filterArgs, limit, offset],
    }),
    client.execute({
      sql: `SELECT COUNT(*) AS count FROM cheatsheet_sections s
        JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
        ${where}`,
      args: filterArgs,
    }),
  ]);
  return {
    items: records.rows.map((row) => {
      const section = sectionFromRow(row);
      const { content, ...summary } = section;
      return summary;
    }),
    total: Number(count.rows[0].count),
    page,
    limit,
  };
}

function normalizeDiscipline(data, { partial = false } = {}) {
  assertObject(data, "Discipline");
  const fields = {
    slug: normalizeSlug,
    title: (value) => normalizeText(value, "title", { max: 160, allowEmpty: false }),
    description: (value) => normalizeText(value, "description", { max: 600 }),
    overview: (value) => normalizeText(value, "overview", { max: 50_000 }),
    objectives: (value) => normalizeStringArray(value, "objectives"),
    prerequisites: (value) => normalizeStringArray(value, "prerequisites"),
    technologies: (value) => normalizeStringArray(value, "technologies"),
    resources: normalizeResources,
    tags: (value) => normalizeTagArray(value, "tags"),
    icon: normalizeIcon,
    sortOrder: normalizeSortOrder,
    published: (value) => Boolean(normalizeBoolean(value, "published")),
  };
  const normalized = {};
  for (const [field, normalize] of Object.entries(fields)) {
    if (Object.hasOwn(data, field)) normalized[field] = normalize(data[field]);
  }
  for (const field of ["slug", "title"]) {
    if (!partial && !Object.hasOwn(normalized, field)) {
      throw new TypeError(`${field} is required.`);
    }
  }
  for (const field of Object.keys(data)) {
    if (!Object.hasOwn(fields, field)) {
      throw new TypeError(`Unsupported discipline field: ${field}.`);
    }
  }
  if (normalized.published && !normalizeDisciplineIsPublishable(data, partial)) {
    throw new TypeError("A published discipline needs a description and overview.");
  }
  return normalized;
}

function normalizeDisciplineIsPublishable(data, partial) {
  if (partial) return true;
  return Boolean(data.description?.trim() && data.overview?.trim());
}

function normalizeSection(data, { partial = false } = {}) {
  assertObject(data, "Section");
  const fields = {
    disciplineId: (value) => normalizeText(value, "disciplineId", { max: 80, allowEmpty: false }),
    slug: normalizeSlug,
    title: (value) => normalizeText(value, "title", { max: 160, allowEmpty: false }),
    summary: (value) => normalizeText(value, "summary", { max: 600 }),
    kind(value) {
      if (!sectionKinds.has(value)) {
        throw new TypeError("kind is not a supported cheatsheet content type.");
      }
      return value;
    },
    content: (value) => normalizeText(value, "content", { max: 200_000 }),
    platform: (value) => normalizeText(value, "platform", { max: 120, allowEmpty: false }),
    difficulty: (value) => normalizeText(value, "difficulty", { max: 40, allowEmpty: false }),
    tags: (value) => normalizeTagArray(value, "tags"),
    relatedSlugs: (value) => normalizeStringArray(value, "relatedSlugs"),
    sortOrder: normalizeSortOrder,
    version: (value) => normalizeText(value, "version", { max: 40, allowEmpty: false }),
    published: (value) => Boolean(normalizeBoolean(value, "published")),
  };
  const normalized = {};
  for (const [field, normalize] of Object.entries(fields)) {
    if (Object.hasOwn(data, field)) normalized[field] = normalize(data[field]);
  }
  for (const field of ["disciplineId", "slug", "title", "kind"]) {
    if (!partial && !Object.hasOwn(normalized, field)) {
      throw new TypeError(`${field} is required.`);
    }
  }
  for (const field of Object.keys(data)) {
    if (!Object.hasOwn(fields, field)) {
      throw new TypeError(`Unsupported section field: ${field}.`);
    }
  }
  if (normalized.published) {
    const summary = normalized.summary ?? data.summary;
    const content = normalized.content ?? data.content;
    if (!summary?.trim() || (typeof content !== "string" || content.trim().length < 80)) {
      throw new TypeError("A published section needs a summary and at least 80 characters of documentation.");
    }
  }
  return normalized;
}

function disciplineColumns(data) {
  const columnMap = {
    slug: "slug",
    title: "title",
    description: "description",
    overview: "overview_md",
    objectives: "objectives_json",
    prerequisites: "prerequisites_json",
    technologies: "technologies_json",
    resources: "resources_json",
    tags: "tags_json",
    icon: "icon",
    sortOrder: "sort_order",
    published: "published",
  };
  const values = {};
  for (const [field, column] of Object.entries(columnMap)) {
    if (!Object.hasOwn(data, field)) continue;
    const value = data[field];
    values[column] = Array.isArray(value)
      ? JSON.stringify(value)
      : field === "published"
        ? Number(value)
        : value;
  }
  return values;
}

function sectionColumns(data) {
  const columnMap = {
    disciplineId: "discipline_id",
    slug: "slug",
    title: "title",
    summary: "summary",
    kind: "kind",
    content: "content_md",
    platform: "platform",
    difficulty: "difficulty",
    tags: "tags_json",
    relatedSlugs: "related_slugs_json",
    sortOrder: "sort_order",
    version: "version",
    published: "published",
  };
  const values = {};
  for (const [field, column] of Object.entries(columnMap)) {
    if (!Object.hasOwn(data, field)) continue;
    const value = data[field];
    values[column] = Array.isArray(value)
      ? JSON.stringify(value)
      : field === "published"
        ? Number(value)
        : value;
  }
  return values;
}

async function getRawDiscipline(id, client) {
  const result = await client.execute({
    sql: "SELECT * FROM cheatsheet_disciplines WHERE id = ?",
    args: [id],
  });
  return result.rows[0] ?? null;
}

async function getRawSection(id, client) {
  const result = await client.execute({
    sql: "SELECT * FROM cheatsheet_sections WHERE id = ?",
    args: [id],
  });
  return result.rows[0] ?? null;
}

export async function createDiscipline(data, client = getDatabaseClient()) {
  const normalized = normalizeDiscipline(data);
  if (normalized.published && !(normalized.description && normalized.overview)) {
    throw new TypeError("A published discipline needs a description and overview.");
  }
  if (normalized.published) {
    throw new TypeError("Add at least one published subsection before publishing a discipline.");
  }
  const id = randomUUID();
  const now = new Date().toISOString();
  const columns = disciplineColumns(normalized);
  const entries = Object.entries(columns);
  await client.execute({
    sql: `INSERT INTO cheatsheet_disciplines
      (id, ${entries.map(([column]) => column).join(", ")}, created_at, updated_at)
      VALUES (?, ${entries.map(() => "?").join(", ")}, ?, ?)`,
    args: [id, ...entries.map(([, value]) => value), now, now],
  });
  return getRawDiscipline(id, client);
}

export async function updateDiscipline(id, data, client = getDatabaseClient()) {
  const normalized = normalizeDiscipline(data, { partial: true });
  if (!Object.keys(normalized).length) {
    throw new TypeError("At least one discipline field must be provided.");
  }
  if (normalized.published) {
    const current = await getRawDiscipline(id, client);
    if (!current) return null;
    const description = normalized.description ?? current.description;
    const overview = normalized.overview ?? current.overview_md;
    if (!description.trim() || !overview.trim()) {
      throw new TypeError("A published discipline needs a description and overview.");
    }
    const sections = await client.execute({
      sql: "SELECT 1 FROM cheatsheet_sections WHERE discipline_id = ? AND published = 1 LIMIT 1",
      args: [id],
    });
    if (!sections.rows.length) {
      throw new TypeError("Add at least one published subsection before publishing a discipline.");
    }
  }
  const columns = disciplineColumns(normalized);
  const entries = Object.entries(columns);
  const result = await client.execute({
    sql: `UPDATE cheatsheet_disciplines SET
      ${entries.map(([column]) => `${column} = ?`).join(", ")},
      updated_at = ? WHERE id = ?`,
    args: [...entries.map(([, value]) => value), new Date().toISOString(), id],
  });
  return result.rowsAffected ? getRawDiscipline(id, client) : null;
}

export async function deleteDiscipline(id, client = getDatabaseClient()) {
  const count = await client.execute({
    sql: "SELECT COUNT(*) AS count FROM cheatsheet_sections WHERE discipline_id = ?",
    args: [id],
  });
  if (Number(count.rows[0].count) > 0) {
    const error = new Error("Delete or move the discipline's subsections before deleting it.");
    error.code = "CHEATSHEET_HAS_SECTIONS";
    throw error;
  }
  const result = await client.execute({
    sql: "DELETE FROM cheatsheet_disciplines WHERE id = ?",
    args: [id],
  });
  return result.rowsAffected > 0;
}

export async function createSection(data, client = getDatabaseClient()) {
  const normalized = normalizeSection(data);
  const parent = await getRawDiscipline(normalized.disciplineId, client);
  if (!parent) return null;
  const id = randomUUID();
  const now = new Date().toISOString();
  const columns = sectionColumns(normalized);
  const entries = Object.entries(columns);
  await client.execute({
    sql: `INSERT INTO cheatsheet_sections
      (id, ${entries.map(([column]) => column).join(", ")}, created_at, updated_at)
      VALUES (?, ${entries.map(() => "?").join(", ")}, ?, ?)`,
    args: [id, ...entries.map(([, value]) => value), now, now],
  });
  return getRawSection(id, client);
}

export async function updateSection(id, data, client = getDatabaseClient()) {
  let update = data;
  if (data?.published === true) {
    const current = await getRawSection(id, client);
    if (!current) return null;
    update = {
      ...data,
      summary: data.summary ?? current.summary,
      content: data.content ?? current.content_md,
    };
  }
  const normalized = normalizeSection(update, { partial: true });
  if (!Object.keys(normalized).length) {
    throw new TypeError("At least one section field must be provided.");
  }
  const columns = sectionColumns(normalized);
  const entries = Object.entries(columns);
  const result = await client.execute({
    sql: `UPDATE cheatsheet_sections SET
      ${entries.map(([column]) => `${column} = ?`).join(", ")},
      updated_at = ? WHERE id = ?`,
    args: [...entries.map(([, value]) => value), new Date().toISOString(), id],
  });
  return result.rowsAffected ? getRawSection(id, client) : null;
}

export async function deleteSection(id, client = getDatabaseClient()) {
  const result = await client.execute({
    sql: `DELETE FROM cheatsheet_sections
      WHERE id = ?
        AND NOT (
          published = 1
          AND EXISTS (
            SELECT 1 FROM cheatsheet_disciplines d
            WHERE d.id = cheatsheet_sections.discipline_id AND d.published = 1
          )
          AND NOT EXISTS (
            SELECT 1 FROM cheatsheet_sections other
            WHERE other.discipline_id = cheatsheet_sections.discipline_id
              AND other.published = 1 AND other.id <> ?
          )
        )`,
    args: [id, id],
  });
  if (result.rowsAffected) return true;
  const current = await getRawSection(id, client);
  if (!current) return false;
  const error = new Error(
    "Unpublish the discipline or publish another subsection before deleting its last published subsection.",
  );
  error.code = "CHEATSHEET_LAST_PUBLISHED_SECTION";
  throw error;
}

export async function reorderSections(disciplineId, orderedIds, client = getDatabaseClient()) {
  const ids = normalizeStringArray(orderedIds, "orderedIds", 500);
  if (new Set(ids).size !== ids.length) {
    throw new TypeError("orderedIds cannot contain duplicates.");
  }
  const current = await client.execute({
    sql: "SELECT id FROM cheatsheet_sections WHERE discipline_id = ?",
    args: [disciplineId],
  });
  const currentIds = new Set(current.rows.map((row) => row.id));
  if (ids.length !== currentIds.size || ids.some((id) => !currentIds.has(id))) {
    throw new TypeError("orderedIds must include every subsection exactly once.");
  }
  const now = new Date().toISOString();
  await client.batch(
    ids.map((id, sortOrder) => ({
      sql: "UPDATE cheatsheet_sections SET sort_order = ?, updated_at = ? WHERE id = ? AND discipline_id = ?",
      args: [sortOrder, now, id, disciplineId],
    })),
    "write",
  );
  return getDisciplineBySlug(
    (await getRawDiscipline(disciplineId, client))?.slug,
    { includeDrafts: true },
    client,
  );
}

function fuzzyScore(query, text) {
  const normalizedQuery = query.toLowerCase().trim();
  const normalizedText = text.toLowerCase();
  if (!normalizedQuery || !normalizedText) return 0;
  const matchAt = normalizedText.indexOf(normalizedQuery);
  if (matchAt >= 0) return 100 - Math.min(matchAt, 40);

  const words = normalizedText.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((word) => word.startsWith(normalizedQuery))) return 75;

  let queryIndex = 0;
  let gaps = 0;
  let lastMatch = -1;
  for (let index = 0; index < normalizedText.length; index += 1) {
    if (normalizedText[index] !== normalizedQuery[queryIndex]) continue;
    if (lastMatch >= 0) gaps += index - lastMatch - 1;
    lastMatch = index;
    queryIndex += 1;
    if (queryIndex === normalizedQuery.length) {
      return Math.max(1, 45 - gaps - Math.floor(index / 20));
    }
  }
  return 0;
}

export async function searchCheatsheets(query, client = getDatabaseClient()) {
  const search = normalizeText(query, "query", { max: 80 }).toLowerCase();
  if (search.length < 2) throw new TypeError("query must contain at least 2 characters.");

  const [disciplines, sections] = await Promise.all([
    client.execute(
      "SELECT slug, title, description, overview_md, tags_json FROM cheatsheet_disciplines WHERE published = 1",
    ),
    client.execute({
      sql: `SELECT s.id, s.slug, s.title, s.summary, s.kind, s.platform,
          s.tags_json, s.content_md, d.slug AS discipline_slug,
          d.title AS discipline_title
        FROM cheatsheet_sections s
        JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
        WHERE s.published = 1 AND d.published = 1`,
    }),
  ]);
  const results = [];
  for (const row of disciplines.rows) {
    const text = [
      row.title,
      row.description,
      row.overview_md,
      ...parseArray(row.tags_json, "discipline tags"),
    ].join(" ");
    const score = fuzzyScore(search, text);
    if (score > 0) {
      results.push({
        type: "discipline",
        slug: row.slug,
        title: row.title,
        description: row.description,
        disciplineSlug: row.slug,
        score,
      });
    }
  }
  for (const row of sections.rows) {
    const text = [
      row.title,
      row.summary,
      row.content_md,
      row.platform,
      ...parseArray(row.tags_json, "section tags"),
    ].join(" ");
    const score = fuzzyScore(search, text);
    if (score > 0) {
      results.push({
        type: row.kind,
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.summary,
        disciplineSlug: row.discipline_slug,
        disciplineTitle: row.discipline_title,
        platform: row.platform,
        score,
      });
    }
  }
  return results
    .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title))
    .slice(0, 50);
}

export function recordFromRow(type, row) {
  return type === "discipline" ? disciplineFromRow(row) : sectionFromRow(row);
}
