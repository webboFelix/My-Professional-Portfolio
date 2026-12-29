import { readFileSync, existsSync } from "node:fs";

/**
 * Reads a runtime secret from a Docker mounted file or falls back to an
 * environment variable for local development.
 *
 * Docker-mounted secrets are preferred because production credential values
 * are not placed in Compose environment entries or process arguments.
 *
 * @param {string} name - Secret name and mounted file name under /run/secrets.
 * @param {{required?: boolean, defaultValue?: string}} [options] Configuration options.
 * @returns {string} Trimmed secret value or the configured default.
 * @throws {Error} When a required secret is missing or unreadable.
 */
export function getSecret(name, { required = false, defaultValue = "" } = {}) {
  const secretPath = `/run/secrets/${name}`;

  try {
    if (existsSync(secretPath)) {
      const value = readFileSync(secretPath, "utf8").trim();
      if (value) return value;
    }
  } catch (error) {
    throw new Error(
      `Unable to read runtime secret '${name}': ${error?.code || error?.name || "unknown error"}`,
    );
  }

  const lowercaseValue =
    typeof process.env[name] === "string" ? process.env[name].trim() : "";
  const uppercaseName = name.toUpperCase();
  const uppercaseValue =
    typeof process.env[uppercaseName] === "string"
      ? process.env[uppercaseName].trim()
      : "";
  const environmentValue = lowercaseValue || uppercaseValue;
  const value = environmentValue || defaultValue;
  if (required && !value) {
    throw new Error(`Missing required configuration: ${name}`);
  }
  return value;
}
