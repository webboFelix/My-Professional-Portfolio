import { existsSync, readFileSync } from "node:fs";

/**
 * Reads a runtime secret from `/run/secrets` or falls back to environment
 * variables for local development. No secret value is logged or returned in
 * application HTTP responses.
 *
 * @param name - Secret name and mounted file name.
 * @param required - Whether startup or authentication must fail when missing.
 * @returns The trimmed secret value, or an empty string when optional.
 * @throws Error when a required secret is missing or a mount cannot be read.
 */
export function getSecret(name: string, required = false): string {
  const secretPath = `/run/secrets/${name}`;

  try {
    if (existsSync(secretPath)) {
      const value = readFileSync(secretPath, "utf8").trim();
      if (value) return value;
    }
  } catch (error) {
    throw new Error(
      `Unable to read runtime secret '${name}': ${error instanceof Error ? error.name : "unknown error"}`,
    );
  }

  const value = process.env[name]?.trim() || "";
  if (required && !value) {
    throw new Error(`Missing required configuration: ${name}`);
  }
  return value;
}
