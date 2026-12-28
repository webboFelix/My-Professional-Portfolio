import { closeDatabaseClient, getDatabaseClient } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";

let startupStep = "initializing database client";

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

  const shutdown = (signal) => {
    server.close(async (error) => {
      if (error) {
        console.error(`API shutdown failed after ${signal} (${error.code || error.name}).`);
        process.exitCode = 1;
      }
      await closeDatabaseClient();
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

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
