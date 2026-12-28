import { getDatabaseClient } from "./client.js";

const TABLE = "documents";

export async function createDocumentMetadata(document, client = getDatabaseClient()) {
  const uploadedAt = document.uploadedAt;
  const result = await client.execute({
    sql: `INSERT INTO ${TABLE} (
      id, title, original_name, extension, mime_type, size, storage_provider,
      cloudinary_url, cloudinary_public_id, preview_url, preview_public_id,
      description, uploaded_at, modified_at, created_at, updated_at,
      legacy_permissions_json
    ) VALUES (?, ?, ?, ?, ?, ?, 'cloudinary', ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]')
    RETURNING *`,
    args: [
      document.id,
      document.title,
      document.originalName,
      document.extension,
      document.mimeType,
      document.size,
      document.cloudinaryUrl,
      document.cloudinaryPublicId,
      document.previewUrl,
      document.previewPublicId,
      document.description,
      uploadedAt,
      document.modifiedAt,
      document.createdAt,
      document.updatedAt,
    ],
  });
  const record = result.rows[0];
  if (!record) {
    throw new Error("Turso did not save the document metadata.");
  }
  return record;
}

export async function getDocumentMetadata(id, client = getDatabaseClient()) {
  const result = await client.execute({
    sql: `SELECT * FROM ${TABLE} WHERE id = ?`,
    args: [id],
  });
  return result.rows[0] || null;
}

export async function listDocumentMetadata(client = getDatabaseClient()) {
  const result = await client.execute(
    `SELECT * FROM ${TABLE} ORDER BY uploaded_at DESC`,
  );
  return result.rows;
}

export async function updateDocumentMetadata(
  id,
  { title, description, modifiedAt },
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `UPDATE ${TABLE}
      SET title = ?, description = ?, modified_at = ?, updated_at = ?
      WHERE id = ?
      RETURNING *`,
    args: [title, description, modifiedAt, modifiedAt, id],
  });
  return result.rows[0] || null;
}

export async function deleteDocumentMetadata(id, client = getDatabaseClient()) {
  const result = await client.execute({
    sql: `DELETE FROM ${TABLE} WHERE id = ?`,
    args: [id],
  });
  return result.rowsAffected === 1;
}
