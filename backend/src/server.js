import { closeDatabaseClient, getDatabaseClient } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";

async function start() {
  const client = getDatabaseClient();
  await runMigrations(client);
  await client.execute("SELECT 1");

  const { default: app } = await import("./app.js");
  const port = Number(process.env.PORT) || 5000;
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

start().catch((error) => {
  console.error(`API startup failed (${error?.code || error?.name || "unknown error"}).`);
  process.exitCode = 1;
});
