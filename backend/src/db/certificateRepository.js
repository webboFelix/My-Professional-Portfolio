import { getDatabaseClient } from "./client.js";

const publicFields = `
  id, title, issuer, description, credential_id, credential_url,
  certificate_file_url, thumbnail_url, issue_date, expiry_date,
  does_not_expire, skills_json, category, verification_status,
  is_featured, display_order, created_at, updated_at
`;

function toCertificate(row) {
  const skills = JSON.parse(row.skills_json);
  if (!Array.isArray(skills) || !skills.every((skill) => typeof skill === "string")) {
    throw new Error("Stored certificate skills are invalid.");
  }

  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer,
    description: row.description,
    credentialId: row.credential_id,
    credentialUrl: row.credential_url,
    certificateFileUrl: row.certificate_file_url,
    thumbnailUrl: row.thumbnail_url,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    doesNotExpire: Boolean(row.does_not_expire),
    skills,
    category: row.category,
    verificationStatus: row.verification_status,
    isFeatured: Boolean(row.is_featured),
    displayOrder: Number(row.display_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toAdminCertificate(row) {
  return {
    ...toCertificate(row),
    status: row.status,
  };
}

function validateOptions({ page, limit, search, issuer, category }) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError("page must be a positive integer.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError("limit must be an integer between 1 and 100.");
  }
  for (const [name, value, maxLength] of [
    ["search", search, 100],
    ["issuer", issuer, 100],
    ["category", category, 80],
  ]) {
    if (typeof value !== "string" || value.length > maxLength) {
      throw new TypeError(`${name} must be text no longer than ${maxLength} characters.`);
    }
  }
}

function escapeLike(value) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function buildWhere({ search, issuer, category }) {
  const clauses = ["status = 'published'"];
  const args = [];

  if (search.trim()) {
    const term = escapeLike(search.trim());
    clauses.push(
      "(lower(title) LIKE lower(?) ESCAPE '\\' OR lower(issuer) LIKE lower(?) ESCAPE '\\' OR lower(coalesce(description, '')) LIKE lower(?) ESCAPE '\\' OR lower(coalesce(category, '')) LIKE lower(?) ESCAPE '\\')",
    );
    args.push(term, term, term, term);
  }
  if (issuer.trim()) {
    clauses.push("lower(issuer) = lower(?)");
    args.push(issuer.trim());
  }
  if (category.trim()) {
    clauses.push("lower(category) = lower(?)");
    args.push(category.trim());
  }
  return { sql: `WHERE ${clauses.join(" AND ")}`, args };
}

export async function listPublishedCertificates(
  { page = 1, limit = 20, search = "", issuer = "", category = "" } = {},
  client = getDatabaseClient(),
) {
  validateOptions({ page, limit, search, issuer, category });
  const where = buildWhere({ search, issuer, category });
  const offset = (page - 1) * limit;
  const [records, count] = await Promise.all([
    client.execute({
      sql: `SELECT ${publicFields} FROM certificates ${where.sql}
        ORDER BY is_featured DESC, display_order ASC, issue_date DESC LIMIT ? OFFSET ?`,
      args: [...where.args, limit, offset],
    }),
    client.execute({
      sql: `SELECT COUNT(*) AS count FROM certificates ${where.sql}`,
      args: where.args,
    }),
  ]);
  return {
    items: records.rows.map(toCertificate),
    total: Number(count.rows[0].count),
    page,
    limit,
  };
}

export async function getPublishedCertificateById(
  id,
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `SELECT ${publicFields} FROM certificates WHERE id = ? AND status = 'published'`,
    args: [id],
  });
  return result.rows[0] ? toCertificate(result.rows[0]) : null;
}

export async function countPublishedCertificates(client = getDatabaseClient()) {
  const result = await client.execute(
    "SELECT COUNT(*) AS count FROM certificates WHERE status = 'published'",
  );
  return Number(result.rows[0].count);
}

export async function listPublishedCertificateFacets(
  client = getDatabaseClient(),
) {
  const [categories, issuers] = await Promise.all([
    client.execute(`
      SELECT DISTINCT category AS value FROM certificates
      WHERE status = 'published' AND category IS NOT NULL AND trim(category) <> ''
      ORDER BY value
    `),
    client.execute(`
      SELECT DISTINCT issuer AS value FROM certificates
      WHERE status = 'published' AND issuer IS NOT NULL AND trim(issuer) <> ''
      ORDER BY value
    `),
  ]);
  return {
    categories: categories.rows.map((row) => row.value),
    issuers: issuers.rows.map((row) => row.value),
  };
}

export async function listAdminCertificates(
  { page = 1, limit = 100 } = {},
  client = getDatabaseClient(),
) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError("page must be a positive integer.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError("limit must be an integer between 1 and 100.");
  }

  const offset = (page - 1) * limit;
  const [records, count] = await Promise.all([
    client.execute({
      sql: `SELECT ${publicFields}, status FROM certificates
        ORDER BY updated_at DESC, id LIMIT ? OFFSET ?`,
      args: [limit, offset],
    }),
    client.execute("SELECT COUNT(*) AS count FROM certificates"),
  ]);
  return {
    items: records.rows.map(toAdminCertificate),
    total: Number(count.rows[0].count),
    page,
    limit,
  };
}

export async function createCertificate(
  certificate,
  client = getDatabaseClient(),
) {
  const now = new Date().toISOString();
  await client.execute({
    sql: `INSERT INTO certificates (
      id, title, issuer, description, credential_id, credential_url,
      certificate_file_url, certificate_file_key, thumbnail_url, issue_date,
      expiry_date, does_not_expire, skills_json, category, status,
      verification_status, is_featured, display_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      certificate.id,
      certificate.title,
      certificate.issuer,
      certificate.description,
      certificate.credentialId,
      certificate.credentialUrl,
      certificate.certificateFileUrl,
      certificate.certificateFileKey,
      certificate.thumbnailUrl,
      certificate.issueDate,
      certificate.expiryDate,
      certificate.doesNotExpire ? 1 : 0,
      JSON.stringify(certificate.skills),
      certificate.category,
      certificate.status,
      certificate.verificationStatus,
      certificate.isFeatured ? 1 : 0,
      certificate.displayOrder,
      now,
      now,
    ],
  });
  return getAdminCertificateById(certificate.id, client);
}

export async function getAdminCertificateById(
  id,
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `SELECT ${publicFields}, status FROM certificates WHERE id = ?`,
    args: [id],
  });
  return result.rows[0] ? toAdminCertificate(result.rows[0]) : null;
}

export async function updateCertificateStatus(
  id,
  status,
  client = getDatabaseClient(),
) {
  await client.execute({
    sql: "UPDATE certificates SET status = ?, updated_at = ? WHERE id = ?",
    args: [status, new Date().toISOString(), id],
  });
  return getAdminCertificateById(id, client);
}
