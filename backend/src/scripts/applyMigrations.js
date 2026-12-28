import { closeDatabaseClient, getDatabaseClient } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";

async function main() {
  const client = getDatabaseClient();
  try {
    const applied = await runMigrations(client);
    console.log(
      applied.length
        ? `Applied migrations: ${applied.join(", ")}`
        : "Database schema is already current.",
    );
  } finally {
    await closeDatabaseClient();
  }
}

main().catch((error) => {
  console.error(`Database migration failed (${error?.code || error?.name || "unknown error"}).`);
  process.exitCode = 1;
});
