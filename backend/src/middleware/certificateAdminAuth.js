import { timingSafeEqual } from "node:crypto";
import { getSecret } from "../config/secrets.js";

export function isValidCertificateAdminToken(providedToken, expectedToken) {
  if (
    typeof providedToken !== "string" ||
    typeof expectedToken !== "string" ||
    Buffer.byteLength(expectedToken) < 32
  ) {
    return false;
  }

  const provided = Buffer.from(providedToken);
  const expected = Buffer.from(expectedToken);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function requireCertificateAdmin(req, res, next) {
  const expectedToken = getSecret("certificate_admin_token", { required: false });
  if (typeof expectedToken !== "string" || Buffer.byteLength(expectedToken) < 32) {
    return res.status(503).json({
      error: "Certificate management is disabled until a strong admin token is configured.",
    });
  }

  if (!isValidCertificateAdminToken(req.get("X-Certificate-Admin-Token"), expectedToken)) {
    return res.status(401).json({ error: "Certificate admin access is required." });
  }

  return next();
}
