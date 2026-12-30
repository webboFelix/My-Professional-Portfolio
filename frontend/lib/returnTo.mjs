const safeOrigin = "https://portfolio.invalid";

/**
 * Accepts only same-origin path destinations and rejects the gate itself.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function sanitizeReturnTo(value) {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 2048 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return null;
  }

  let destination;
  let decodedPath;
  try {
    destination = new URL(value, safeOrigin);
    decodedPath = decodeURIComponent(destination.pathname);
  } catch {
    return null;
  }

  if (
    destination.origin !== safeOrigin ||
    decodedPath.startsWith("//") ||
    decodedPath.includes("\\") ||
    /^\/gate(?:\/|$)/i.test(decodedPath)
  ) {
    return null;
  }

  return `${destination.pathname}${destination.search}${destination.hash}`;
}
