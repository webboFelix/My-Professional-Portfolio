import { randomUUID } from "node:crypto";
import express from "express";
import rateLimit from "express-rate-limit";
import argon2 from "argon2";
import { getDatabaseClient } from "../db/client.js";
import { writeAuditEvent } from "../db/auditRepository.js";
import {
  createSession,
  revokeSession,
} from "../db/sessionRepository.js";
import {
  findUserByEmail,
} from "../db/userRepository.js";
import { hashSessionToken, createSessionToken } from "../auth/crypto.js";
import { isValidEmail, normalizeEmail } from "../auth/email.js";
import {
  hashPassword,
  isValidPassword,
  passwordRequirements,
  verifyPassword,
} from "../auth/password.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
const sessionDurationMs = 8 * 60 * 60 * 1000;
const dummyPasswordHash = argon2.hash(randomUUID(), {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
});
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Try again later." },
});
const passwordChangeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many password change attempts. Try again later." },
});

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

router.post(
  "/login",
  loginRateLimit,
  asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;
    const emailValid = isValidEmail(email);
    const user = emailValid ? await findUserByEmail(email) : null;
    const passwordHash = user?.password_hash ?? (await dummyPasswordHash);
    const passwordMatches =
      typeof password === "string" && password.length <= 1024
        ? await verifyPassword(passwordHash, password)
        : false;

    if (!user || Number(user.is_active) !== 1 || !passwordMatches) {
      await writeAuditEvent({
        eventType: "failed_login",
      });
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (user.role !== "administrator") {
      await writeAuditEvent({
        eventType: "failed_login",
      });
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = createSessionToken();
    const expiresAt = new Date(Date.now() + sessionDurationMs).toISOString();
    const created = await createSession({
      id: randomUUID(),
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt,
    });
    if (!created) {
      await writeAuditEvent({ eventType: "failed_login" });
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.set("Cache-Control", "no-store");
    return res.json({
      sessionToken: token,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });
  }),
);

router.get(
  "/me",
  requireAdministrator,
  (req, res) => res.json(req.adminUser),
);

router.post(
  "/logout",
  requireAdministrator,
  asyncRoute(async (req, res) => {
    await revokeSession(req.adminSession.id);
    await Promise.all([
      writeAuditEvent({ userId: req.adminUser.id, eventType: "logout" }),
      writeAuditEvent({ userId: req.adminUser.id, eventType: "session_revoked" }),
    ]);
    return res.status(204).end();
  }),
);

router.put(
  "/password",
  passwordChangeRateLimit,
  requireAdministrator,
  asyncRoute(async (req, res) => {
    const currentPassword = req.body?.currentPassword;
    const newPassword = req.body?.newPassword;
    const user = await findUserByEmail(req.adminUser.email);

    if (
      !user ||
      typeof currentPassword !== "string" ||
      currentPassword.length > 1024 ||
      !(await verifyPassword(user.password_hash, currentPassword))
    ) {
      return res.status(400).json({ error: "Current password is incorrect." });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ error: passwordRequirements });
    }

    const passwordHash = await hashPassword(newPassword);
    const client = getDatabaseClient();
    const now = new Date().toISOString();
    await client.batch(
      [
        {
          sql: "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
          args: [passwordHash, now, req.adminUser.id],
        },
        {
          sql: `UPDATE sessions SET revoked_at = ?
            WHERE user_id = ? AND id <> ? AND revoked_at IS NULL`,
          args: [now, req.adminUser.id, req.adminSession.id],
        },
        {
          sql: `INSERT INTO auth_audit_events (id, user_id, event_type, created_at)
            VALUES (?, ?, 'password_change', ?)`,
          args: [randomUUID(), req.adminUser.id, now],
        },
        {
          sql: `INSERT INTO auth_audit_events (id, user_id, event_type, created_at)
            VALUES (?, ?, 'session_revoked', ?)`,
          args: [randomUUID(), req.adminUser.id, now],
        },
      ],
      "write",
    );
    return res.status(204).end();
  }),
);

export default router;
