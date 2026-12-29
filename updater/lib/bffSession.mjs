import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const cookieVersion = "v1";
const sessionTokenPattern = /^[A-Za-z0-9_-]{43}$/;

function encryptionKey(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new Error("BFF_COOKIE_SECRET must contain at least 32 bytes.");
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

/**
 * Encrypts the backend-only bearer token before it is stored in the browser cookie.
 *
 * @param {string} token - Opaque backend session token.
 * @param {string} expiresAt - Backend-issued UTC expiration timestamp.
 * @param {string} secret - Server-side cookie encryption secret.
 * @returns {string} Authenticated, base64url-encoded encrypted cookie value.
 */
export function sealBackendSession(token, expiresAt, secret) {
  if (!sessionTokenPattern.test(token) || !Number.isFinite(Date.parse(expiresAt))) {
    throw new TypeError("Invalid backend session data.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(secret), iv);
  cipher.setAAD(Buffer.from(cookieVersion, "utf8"));
  const plaintext = Buffer.from(JSON.stringify({ token, expiresAt }), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    cookieVersion,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

/**
 * Validates and decrypts a BFF cookie. Expired and modified cookies are rejected.
 *
 * @param {string | undefined} value - Cookie value from the incoming request.
 * @param {string} secret - Server-side cookie encryption secret.
 * @param {number} [now=Date.now()] - Current time in milliseconds.
 * @returns {{token: string, expiresAt: string} | null} Session or null if invalid.
 */
export function openBackendSession(value, secret, now = Date.now()) {
  if (typeof value !== "string" || value.length > 2048) return null;
  const [version, encodedIv, encodedTag, encodedCiphertext, ...extra] =
    value.split(".");
  if (
    version !== cookieVersion ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra.length
  ) {
    return null;
  }

  try {
    const iv = Buffer.from(encodedIv, "base64url");
    const tag = Buffer.from(encodedTag, "base64url");
    const ciphertext = Buffer.from(encodedCiphertext, "base64url");
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length > 1024) {
      return null;
    }

    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(secret), iv);
    decipher.setAAD(Buffer.from(cookieVersion, "utf8"));
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    const session = JSON.parse(plaintext);
    const expiresAt = Date.parse(session?.expiresAt);
    if (
      !session ||
      typeof session !== "object" ||
      !sessionTokenPattern.test(session.token) ||
      typeof session.expiresAt !== "string" ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= now
    ) {
      return null;
    }
    return { token: session.token, expiresAt: session.expiresAt };
  } catch {
    return null;
  }
}

/**
 * Requires an exact same-origin Origin header for cookie-authenticated mutations.
 *
 * @param {{url: string, headers: {get(name: string): string | null}}} request
 * @returns {boolean}
 */
export function isSameOriginMutation(request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  return (
    typeof origin === "string" &&
    origin === new URL(request.url).origin &&
    fetchSite !== "cross-site"
  );
}
