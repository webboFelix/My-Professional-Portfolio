import { closeDatabaseClient, getDatabaseClient } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";

let startupStep = "initializing database client";

/**
 * Starts database migrations and connectivity checks before binding the HTTP
 * server. Keeping startup serial prevents serving traffic against an old schema.
 *
 * @returns {Promise<void>} Resolves after the HTTP server begins listening.
 * @throws {Error} Propagates database, migration or HTTP startup failures.
 */
async function start() {
  const client = getDatabaseClient();
  startupStep = "applying database migrations";
  await runMigrations(client);
  startupStep = "checking database connectivity";
  await client.execute("SELECT 1");

  startupStep = "loading API application";
  const { default: app } = await import("./app.js");
  const port = Number(process.env.PORT) || 5000;
  startupStep = "binding HTTP port";
  const server = app.listen(port, () => {
    console.log(`API listening on port ${port}.`);
  });

  let shutdownStarted = false;

  /**
   * Gracefully rejects new HTTP connections and closes the database client.
   * A repeated signal is ignored to prevent concurrent shutdown attempts.
   *
   * @param {string} signal - The operating-system shutdown signal.
   * @returns {Promise<void>} Resolves after HTTP and database cleanup.
   */
  const shutdown = async (signal) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    console.log(`API shutdown initiated by ${signal}.`);

    const closeResult = await new Promise((resolve) => {
      server.close((error) => resolve(error || null));
    });
    if (closeResult) {
      console.error(
        `API shutdown failed after ${signal} (${closeResult.code || closeResult.name}).`,
      );
      process.exitCode = 1;
    }

    await closeDatabaseClient();
    console.log("API shutdown complete.");
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

/**
 * Converts an unknown startup failure into a safe log message.
 * Secret-like environment values and credential-bearing URLs are redacted
 * before the error is written to container logs.
 *
 * @param {unknown} error - The error encountered during API startup.
 * @returns {string} A redacted, human-readable error message.
 */
function safeStartupErrorMessage(error) {
  let message =
    error instanceof Error ? error.message : "Unknown startup error.";
  const secretValues = Object.entries(process.env)
    .filter(
      ([name, value]) =>
        value &&
        value.length >= 8 &&
        /TOKEN|SECRET|PASSWORD|API_KEY|AUTH/i.test(name),
    )
    .map(([, value]) => value)
    .sort((first, second) => second.length - first.length);

  for (const secret of secretValues) {
    message = message.replaceAll(secret, "[redacted]");
  }

  return message
    .replace(
      /((?:https?|libsql|wss?):\/\/[^:\s/@]+:)[^@\s/]+@/gi,
      "$1[redacted]@",
    )
    .replace(
      /((?:https?|libsql|wss?):\/\/[^\s?#]+)\?[^\s#]*/gi,
      "$1?[redacted]",
    );
}

start().catch((error) => {
  const errorName =
    error instanceof Error ? error.name : "unknown error";
  const errorCode =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : errorName;
  console.error(
    `API startup failed during ${startupStep} (${errorCode}): ${safeStartupErrorMessage(error)}`,
  );
  process.exitCode = 1;
});
