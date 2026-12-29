import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "./client.js";

export async function findUserByEmail(email, client = getDatabaseClient()) {
  const result = await client.execute({
    sql: `SELECT id, email, full_name, password_hash, role, is_active,
        created_at, updated_at, last_login_at
      FROM users WHERE email = ?`,
    args: [email.trim().toLowerCase()],
  });
  return result.rows[0] ?? null;
}

export async function hasAdministrator(client = getDatabaseClient()) {
  const result = await client.execute(
    "SELECT 1 FROM users WHERE role = 'administrator' LIMIT 1",
  );
  return result.rows.length > 0;
}

export async function createInitialAdministrator(
  { id = randomUUID(), email, fullName, passwordHash },
  client = getDatabaseClient(),
) {
  const now = new Date().toISOString();
  const normalizedEmail = email.trim().toLowerCase();
  const results = await client.batch(
    [
      {
        sql: `INSERT INTO users (
            id, email, full_name, password_hash, role, is_active,
            created_at, updated_at, last_login_at
          )
          SELECT ?, ?, ?, ?, 'administrator', 1, ?, ?, NULL
          WHERE NOT EXISTS (
            SELECT 1 FROM users WHERE role = 'administrator'
          )`,
        args: [id, normalizedEmail, fullName, passwordHash, now, now],
      },
      {
        sql: `INSERT INTO auth_audit_events (
            id, user_id, event_type, created_at
          )
          SELECT ?, id, 'administrator_created', ?
          FROM users WHERE id = ?`,
        args: [randomUUID(), now, id],
      },
    ],
    "write",
  );
  return results[0].rowsAffected === 1;
}

export async function findAdministratorByEmail(
  email,
  client = getDatabaseClient(),
) {
  const result = await client.execute({
    sql: `SELECT id, email, full_name, password_hash, role, is_active
      FROM users WHERE email = ? AND role = 'administrator'`,
    args: [email.trim().toLowerCase()],
  });
  return result.rows[0] ?? null;
}

export async function replaceAdministratorPassword(
  { userId, passwordHash },
  client = getDatabaseClient(),
) {
  const now = new Date().toISOString();
  await client.batch(
    [
      {
        sql: `UPDATE users SET password_hash = ?, updated_at = ?
          WHERE id = ? AND role = 'administrator'`,
        args: [passwordHash, now, userId],
      },
      {
        sql: "UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
        args: [now, userId],
      },
      {
        sql: `INSERT INTO auth_audit_events (id, user_id, event_type, created_at)
          VALUES (?, ?, 'administrator_password_reset', ?)`,
        args: [randomUUID(), userId, now],
      },
      {
        sql: `INSERT INTO auth_audit_events (id, user_id, event_type, created_at)
          VALUES (?, ?, 'session_revoked', ?)`,
        args: [randomUUID(), userId, now],
      },
    ],
    "write",
  );
}
