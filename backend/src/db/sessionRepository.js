import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "./client.js";

export async function createSession(
  { id = randomUUID(), userId, tokenHash, expiresAt },
  client = getDatabaseClient(),
) {
  const now = new Date().toISOString();
  const results = await client.batch(
    [
      {
        sql: `INSERT INTO sessions (
            id, user_id, token_hash, expires_at, created_at
          )
          SELECT ?, id, ?, ?, ? FROM users
          WHERE id = ? AND role = 'administrator' AND is_active = 1`,
        args: [id, tokenHash, expiresAt, now, userId],
      },
      {
        sql: `UPDATE users SET last_login_at = ?, updated_at = ?
          WHERE id = ? AND role = 'administrator' AND is_active = 1`,
        args: [now, now, userId],
      },
      {
        sql: `INSERT INTO auth_audit_events (id, user_id, event_type, created_at)
          SELECT ?, user_id, 'successful_login', ?
          FROM sessions WHERE id = ?`,
        args: [randomUUID(), now, id],
      },
    ],
    "write",
  );
  return results[0].rowsAffected === 1;
}

export async function findSessionByTokenHash(
  tokenHash,
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `SELECT s.id AS session_id, s.user_id, s.expires_at, s.revoked_at,
        u.email, u.full_name, u.role, u.is_active
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
    args: [tokenHash],
  });
  return result.rows[0] ?? null;
}

export async function revokeSession(
  sessionId,
  client = getDatabaseClient(),
) {
  const now = new Date().toISOString();
  await client.execute({
    sql: `UPDATE sessions SET revoked_at = ?
      WHERE id = ? AND revoked_at IS NULL`,
    args: [now, sessionId],
  });
}

