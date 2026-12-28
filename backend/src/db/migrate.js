import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultMigrationDirectory = fileURLToPath(
  new URL("../../migrations/", import.meta.url),
);

export async function runMigrations(
  client,
  migrationDirectory = defaultMigrationDirectory,
) {
  await client.execute("PRAGMA foreign_keys = ON");
  await client.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    )
  `);

  const appliedResult = await client.execute(
    "SELECT version FROM schema_migrations",
  );
  const appliedVersions = new Set(
    appliedResult.rows.map((row) => row.version),
  );
  const migrationFiles = (await readdir(migrationDirectory))
    .filter((name) => /^\d+_.+\.sql$/.test(name))
    .sort();
  const applied = [];

  for (const version of migrationFiles) {
    if (appliedVersions.has(version)) continue;

    const source = await readFile(path.join(migrationDirectory, version), "utf8");
    const statements = source
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);

    if (statements.length === 0) {
      throw new Error(`Migration ${version} contains no SQL statements.`);
    }

    await client.batch(
      [
        ...statements.map((sql) => ({ sql })),
        {
          sql: "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
          args: [version, new Date().toISOString()],
        },
      ],
      "write",
    );
    applied.push(version);
  }

  return applied;
}
