import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "./client.js";

const tables = {
  posts: {
    table: "posts",
    fields: {
      title: { column: "title", required: true },
      slug: { column: "slug", required: true },
      date: { column: "date", required: true },
      content: { column: "content" },
      writeUp: { column: "write_up" },
      writeUpPreview: { column: "write_up_preview" },
      excerpt: { column: "excerpt", required: true },
      wordCount: { column: "word_count", integer: true, required: true, default: 0 },
      readTime: { column: "read_time", integer: true, required: true, default: 0 },
      tags: { column: "tags_json", array: true, tagArray: true, default: [] },
      published: { column: "published", boolean: true, default: false },
      coverImage: { column: "cover_image" },
    },
    orderBy: "date DESC",
    publishedOnly: true,
    slugArray: true,
    searchColumns: ["id", "title", "excerpt", "content", "write_up", "tags_json"],
    categoryColumns: [],
    categoryArrays: ["tags_json"],
  },
  labs: {
    table: "labs",
    fields: {
      title: { column: "title", required: true },
      slug: { column: "slug", required: true },
      date: { column: "date", required: true },
      content: { column: "content" },
      writeUp: { column: "write_up" },
      writeUpPreview: { column: "write_up_preview" },
      difficulty: { column: "difficulty", required: true },
      platform: { column: "platform", required: true },
      tags: { column: "tags_json", array: true, tagArray: true, default: [] },
      published: { column: "published", boolean: true, default: false },
      coverImage: { column: "cover_image" },
    },
    orderBy: "date DESC",
    publishedOnly: true,
    searchColumns: ["id", "title", "content", "write_up", "platform", "difficulty", "tags_json"],
    categoryColumns: ["platform", "difficulty"],
    categoryArrays: ["tags_json"],
  },
  projects: {
    table: "projects",
    fields: {
      title: { column: "title", required: true },
      description: { column: "description" },
      writeUp: { column: "write_up" },
      writeUpPreview: { column: "write_up_preview" },
      githubLink: { column: "github_link" },
      liveLink: { column: "live_link" },
      technologies: {
        column: "technologies_json",
        array: true,
        required: true,
        default: [],
      },
      date: { column: "date", required: true },
      coverImage: { column: "cover_image" },
    },
    orderBy: "date DESC",
    searchColumns: ["id", "title", "description", "write_up", "technologies_json"],
    categoryColumns: [],
    categoryArrays: [],
  },
  contacts: {
    table: "contacts",
    fields: {
      name: { column: "name", required: true },
      email: { column: "email", required: true },
      message: { column: "message", required: true },
      date: { column: "date", required: true },
      read: { column: "read", boolean: true, default: false },
    },
    orderBy: "date DESC",
  },
  videos: {
    table: "videos",
    fields: {
      title: { column: "title", required: true },
      slug: { column: "slug", required: true },
      description: { column: "description", required: true },
      cloudinaryUrl: { column: "cloudinary_url", required: true },
      cloudinaryPublicId: { column: "cloudinary_public_id", required: true },
      duration: { column: "duration", real: true },
      thumbnailUrl: { column: "thumbnail_url" },
      tags: { column: "tags_json", array: true, tagArray: true, default: [] },
      date: { column: "date", required: true },
      published: { column: "published", boolean: true, default: false },
    },
    orderBy: "date DESC",
    publishedOnly: true,
    searchColumns: ["id", "title", "description", "tags_json"],
    categoryColumns: [],
    categoryArrays: ["tags_json"],
  },
};

function configFor(collection) {
  const config = tables[collection];
  if (!config) throw new Error(`Unknown content collection: ${collection}`);
  return config;
}

function parseArray(value, fieldName) {
  if (typeof value !== "string") {
    throw new Error(`Invalid stored array field: ${fieldName}`);
  }
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error(`Invalid stored array field: ${fieldName}`);
  }
  return parsed;
}

function parsePermissions(value) {
  if (value === null || value === undefined) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid stored legacy permissions metadata.");
  }
  return parsed;
}

function toApiRecord(collection, row) {
  const config = configFor(collection);
  const record = {
    $id: row.id,
    id: row.id,
    $createdAt: row.created_at,
    $updatedAt: row.updated_at,
    $permissions: parsePermissions(row.legacy_permissions_json),
  };

  for (const [field, { column, array, boolean }] of Object.entries(config.fields)) {
    const value = row[column];
    record[field] = array
      ? parseArray(value, field)
      : boolean
        ? Boolean(value)
        : value;
  }

  if (config.slugArray) {
    record.slugAliases = parseArray(row.slug_aliases_json, "slugAliases");
  }

  return record;
}

function toPublicApiRecord(collection, row) {
  const { $permissions, ...record } = toApiRecord(collection, row);
  return record;
}

function normalizeArray(value, field) {
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return value;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
        return parsed;
      }
    } catch {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  if (value === undefined && field.default) return field.default;
  throw new TypeError("Array fields must contain strings.");
}

function normalizeTags(value) {
  const seen = new Set();
  return value.flatMap((item) => {
    const tag = item.trim().replace(/\s+/g, " ").toLowerCase();
    if (!tag || seen.has(tag)) return [];
    seen.add(tag);
    return [tag];
  });
}

function serializeValue(value, field, fieldName) {
  if (field.array) {
    const items = normalizeArray(value, field);
    return JSON.stringify(field.tagArray ? normalizeTags(items) : items);
  }
  if (field.boolean) {
    const normalized = value === undefined ? field.default : value;
    if (
      typeof normalized !== "boolean" &&
      normalized !== 0 &&
      normalized !== 1
    ) {
      throw new TypeError(`${fieldName} must be a boolean.`);
    }
    return normalized ? 1 : 0;
  }
  if (value === undefined) return field.default ?? null;
  if (value === null) return null;
  if (field.integer) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new TypeError(`${fieldName} must be a non-negative integer.`);
    }
    return value;
  }
  if (field.real) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new TypeError(`${fieldName} must be a non-negative number.`);
    }
    return value;
  }
  if (typeof value !== "string") {
    throw new TypeError(`${fieldName} must be text.`);
  }
  return value;
}

function assertRequiredFields(config, data) {
  const allowedFields = new Set([
    ...Object.keys(config.fields),
    ...(config.slugArray ? ["slugAliases"] : []),
  ]);
  for (const fieldName of Object.keys(data)) {
    if (!allowedFields.has(fieldName)) {
      throw new TypeError(`Unsupported field: ${fieldName}.`);
    }
  }

  for (const [fieldName, field] of Object.entries(config.fields)) {
    if (field.required) {
      const value = data[fieldName];
      if (
        (value === undefined && field.default === undefined) ||
        value === null ||
        (typeof value === "string" && !value.trim())
      ) {
        throw new TypeError(`${fieldName} is required.`);
      }
    }
  }
}

function normalizePostSlugs(value, existingAliases = []) {
  const slugs = Array.isArray(value) ? value : [value];
  if (
    !slugs.length ||
    !slugs.every((slug) => typeof slug === "string" && slug.trim()) ||
    !Array.isArray(existingAliases) ||
    !existingAliases.every((slug) => typeof slug === "string" && slug.trim())
  ) {
    throw new TypeError("slug must contain non-empty strings.");
  }
  const normalized = slugs.map((slug) => slug.trim());
  return {
    slug: normalized[0],
    aliases: [...normalized.slice(1), ...existingAliases.map((slug) => slug.trim())],
  };
}

export async function listRecords(
  collection,
  { includeDrafts = false } = {},
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  const where =
    config.publishedOnly && !includeDrafts ? "WHERE published = 1" : "";
  const result = await client.execute(
    `SELECT * FROM ${config.table} ${where} ORDER BY ${config.orderBy}`,
  );
  return result.rows.map((row) => toApiRecord(collection, row));
}

function validatePageOptions({ page, limit, search, category }) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError("page must be a positive integer.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError("limit must be an integer between 1 and 100.");
  }
  if (typeof search !== "string" || search.length > 100) {
    throw new TypeError("search must be text no longer than 100 characters.");
  }
  if (typeof category !== "string" || category.length > 80) {
    throw new TypeError("category must be text no longer than 80 characters.");
  }
}

function escapedLike(value) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function pageWhere(config, search, category) {
  const clauses = config.publishedOnly ? ["published = 1"] : [];
  const args = [];

  if (search) {
    clauses.push(
      `(${config.searchColumns
        .map((column) => `lower(${column}) LIKE lower(?) ESCAPE '\\'`)
        .join(" OR ")})`,
    );
    args.push(...config.searchColumns.map(() => escapedLike(search)));
  }

  if (category) {
    if (!config.categoryColumns.length && !config.categoryArrays.length) {
      throw new TypeError("Category filtering is not available for this collection.");
    }
    const categoryClauses = [
      ...config.categoryColumns.map((column) => `lower(${column}) = lower(?)`),
      ...config.categoryArrays.map(
        (column) =>
          `EXISTS (SELECT 1 FROM json_each(${column}) WHERE lower(value) = lower(?))`,
      ),
    ];
    clauses.push(`(${categoryClauses.join(" OR ")})`);
    args.push(...categoryClauses.map(() => category));
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    args,
  };
}

export async function listRecordPage(
  collection,
  { page = 1, limit = 20, search = "", category = "" } = {},
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  validatePageOptions({ page, limit, search, category });
  const where = pageWhere(config, search.trim(), category.trim());
  const offset = (page - 1) * limit;
  const [records, count] = await Promise.all([
    client.execute({
      sql: `SELECT * FROM ${config.table} ${where.sql} ORDER BY ${config.orderBy} LIMIT ? OFFSET ?`,
      args: [...where.args, limit, offset],
    }),
    client.execute({
      sql: `SELECT COUNT(*) AS count FROM ${config.table} ${where.sql}`,
      args: where.args,
    }),
  ]);
  return {
    items: records.rows.map((row) => toPublicApiRecord(collection, row)),
    total: Number(count.rows[0].count),
    page,
    limit,
  };
}

export async function getRecordById(collection, id, client = getDatabaseClient()) {
  const config = configFor(collection);
  const result = await client.execute({
    sql: `SELECT * FROM ${config.table} WHERE id = ?`,
    args: [id],
  });
  return result.rows[0] ? toApiRecord(collection, result.rows[0]) : null;
}

export async function getPublicRecordById(
  collection,
  id,
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  const publishedCondition = config.publishedOnly ? " AND published = 1" : "";
  const result = await client.execute({
    sql: `SELECT * FROM ${config.table} WHERE id = ?${publishedCondition}`,
    args: [id],
  });
  return result.rows[0] ? toPublicApiRecord(collection, result.rows[0]) : null;
}

export async function getRecordBySlug(
  collection,
  slug,
  { includeDrafts = false } = {},
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  if (!config.fields.slug) {
    throw new Error(`Collection does not support slug lookup: ${collection}`);
  }
  const conditions = config.slugArray
    ? "(slug = ? OR EXISTS (SELECT 1 FROM json_each(slug_aliases_json) WHERE value = ?))"
    : "slug = ?";
  const args = config.slugArray ? [slug, slug] : [slug];
  const publishedCondition =
    config.publishedOnly && !includeDrafts ? " AND published = 1" : "";
  const result = await client.execute({
    sql: `SELECT * FROM ${config.table} WHERE ${conditions}${publishedCondition} LIMIT 1`,
    args,
  });
  return result.rows[0] ? toApiRecord(collection, result.rows[0]) : null;
}

export async function createRecord(
  collection,
  data,
  { id = randomUUID(), client = getDatabaseClient() } = {},
) {
  const config = configFor(collection);
  assertRequiredFields(config, data);

  const postSlugs = config.slugArray
    ? normalizePostSlugs(data.slug, data.slugAliases ?? [])
    : null;
  const insertData = postSlugs ? { ...data, slug: postSlugs.slug } : data;
  const entries = Object.entries(config.fields);
  const columns = ["id", ...entries.map(([, field]) => field.column)];
  const values = [
    id,
    ...entries.map(([key, field]) => serializeValue(insertData[key], field, key)),
  ];
  if (config.slugArray) {
    columns.push("slug_aliases_json");
    values.push(JSON.stringify(postSlugs.aliases));
  }

  const now = new Date().toISOString();
  columns.push("created_at", "updated_at");
  values.push(now, now);
  const placeholders = columns.map(() => "?").join(", ");
  await client.execute({
    sql: `INSERT INTO ${config.table} (${columns.join(", ")}) VALUES (${placeholders})`,
    args: values,
  });
  return getRecordById(collection, id, client);
}

export async function updateRecord(
  collection,
  id,
  data,
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  const changes = [];
  const args = [];

  for (const [fieldName, field] of Object.entries(config.fields)) {
    if (!Object.hasOwn(data, fieldName)) continue;
    const value = data[fieldName];
    if (config.slugArray && fieldName === "slug") {
      const slugs = normalizePostSlugs(value, data.slugAliases ?? []);
      changes.push("slug = ?", "slug_aliases_json = ?");
      args.push(slugs.slug, JSON.stringify(slugs.aliases));
      continue;
    }
    changes.push(`${field.column} = ?`);
    args.push(serializeValue(value, field, fieldName));
  }

  if (config.slugArray && Object.hasOwn(data, "slugAliases") && !Object.hasOwn(data, "slug")) {
    changes.push("slug_aliases_json = ?");
    args.push(JSON.stringify(normalizeArray(data.slugAliases, { default: [] })));
  }
  if (!changes.length) throw new TypeError("No supported fields to update.");

  changes.push("updated_at = ?");
  args.push(new Date().toISOString(), id);
  const result = await client.execute({
    sql: `UPDATE ${config.table} SET ${changes.join(", ")} WHERE id = ?`,
    args,
  });
  if (result.rowsAffected === 0) return null;
  return getRecordById(collection, id, client);
}

export async function deleteRecord(collection, id, client = getDatabaseClient()) {
  const config = configFor(collection);
  const result = await client.execute({
    sql: `DELETE FROM ${config.table} WHERE id = ?`,
    args: [id],
  });
  return result.rowsAffected > 0;
}

export async function countRecords(collection, client = getDatabaseClient()) {
  const config = configFor(collection);
  const result = await client.execute(
    `SELECT COUNT(*) AS count FROM ${config.table}`,
  );
  return Number(result.rows[0].count);
}

export async function countPublicRecords(collection, client = getDatabaseClient()) {
  const config = configFor(collection);
  const where = config.publishedOnly ? "WHERE published = 1" : "";
  const result = await client.execute(
    `SELECT COUNT(*) AS count FROM ${config.table} ${where}`,
  );
  return Number(result.rows[0].count);
}

export async function listPublicCategories(
  collection,
  client = getDatabaseClient(),
) {
  const config = configFor(collection);
  const publishedCondition = config.publishedOnly ? "WHERE published = 1" : "";
  const values = [];

  for (const column of config.categoryColumns) {
    const result = await client.execute(
      `SELECT DISTINCT ${column} AS value FROM ${config.table} ${publishedCondition ? "WHERE published = 1 AND" : "WHERE"} ${column} IS NOT NULL AND trim(${column}) <> ''`,
    );
    values.push(...result.rows.map((row) => row.value));
  }
  for (const column of config.categoryArrays) {
    const result = await client.execute(
      `SELECT DISTINCT json_each.value AS value FROM ${config.table}, json_each(${config.table}.${column}) ${publishedCondition ? "WHERE published = 1 AND" : "WHERE"} json_each.value IS NOT NULL AND trim(json_each.value) <> ''`,
    );
    values.push(...result.rows.map((row) => row.value));
  }
  return [
    ...new Set(
      values.filter(
        (value) => typeof value === "string" && value.trim().length > 0,
      ),
    ),
  ].sort((left, right) => left.localeCompare(right));
}

export function recordFromRow(collection, row) {
  return toApiRecord(collection, row);
}
