import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "./client.js";

export async function writeAuditEvent(
  {
    userId = null,
    eventType,
    resource = null,
    action = null,
  },
  client = getDatabaseClient(),
) {
  await client.execute({
    sql: `INSERT INTO auth_audit_events (
        id, user_id, event_type, resource, action, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      randomUUID(),
      userId,
      eventType,
      resource,
      action,
      new Date().toISOString(),
    ],
  });
}
