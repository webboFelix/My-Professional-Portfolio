import { closeDatabaseClient } from "../db/client.js";
import { syncCheatsheetMarkdown } from "../services/cheatsheetMarkdownSync.js";

const uploadRequested = process.argv.includes("--upload");
const confirmation = process.argv.find((argument) => argument.startsWith("--confirm="));
const allowExistingUpdates = process.argv.includes("--allow-updates");
const disciplineArgument = process.argv.find((argument) => argument.startsWith("--disciplines="));
const disciplineSlugs = disciplineArgument
  ? disciplineArgument.slice("--disciplines=".length).split(",").filter(Boolean)
  : undefined;
if (
  disciplineArgument &&
  (!disciplineSlugs.length ||
    disciplineSlugs.some((slug) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)))
) {
  throw new TypeError("--disciplines must be a comma-separated list of URL-safe slugs.");
}

if (uploadRequested && confirmation !== `--confirm=${allowExistingUpdates ? "SYNC_AND_UPDATE" : "SYNC"}`) {
  throw new Error(
    allowExistingUpdates
      ? 'Updating existing content requires --upload --allow-updates --confirm=SYNC_AND_UPDATE.'
      : 'Uploading new content requires --upload --confirm=SYNC.',
  );
}

try {
  const report = await syncCheatsheetMarkdown({
    dryRun: !uploadRequested,
    allowExistingUpdates,
    disciplineSlugs,
  });
  console.log(JSON.stringify(report, null, 2));
  if (report.failed) process.exitCode = 1;
} finally {
  await closeDatabaseClient();
}
