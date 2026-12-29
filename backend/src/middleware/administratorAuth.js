import { writeAuditEvent } from "../db/auditRepository.js";
import { findSessionByTokenHash } from "../db/sessionRepository.js";
import { hashSessionToken } from "../auth/crypto.js";

function unauthorized(res) {
  return res.status(401).json({ error: "Administrator authentication is required." });
}

export async function requireAdministrator(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  const authorization = req.get("Authorization") || "";
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization);
  if (!match) return unauthorized(res);

  try {
    const session = await findSessionByTokenHash(hashSessionToken(match[1]));
    const expiresAt = Date.parse(session?.expires_at);
    if (
      !session ||
      session.revoked_at ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now() ||
      Number(session.is_active) !== 1
    ) {
      return unauthorized(res);
    }

    if (session.role !== "administrator") {
      return res.status(403).json({ error: "Administrator authorization is required." });
    }

    req.adminUser = {
      id: session.user_id,
      email: session.email,
      fullName: session.full_name,
      role: session.role,
    };
    req.adminSession = { id: session.session_id };
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      await writeAuditEvent({
        userId: req.adminUser.id,
        eventType: "admin_action",
        resource: req.baseUrl,
        action: req.method,
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
