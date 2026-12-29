import { closeDatabaseClient } from "../db/client.js";
import { syncCheatsheetMarkdown } from "../services/cheatsheetMarkdownSync.js";

const uploadRequested = process.argv.includes("--upload");
const confirmation = process.argv.find((argument) => argument.startsWith("--confirm="));

if (uploadRequested && confirmation !== "--confirm=SYNC") {
  throw new Error('Uploading requires both --upload and --confirm=SYNC.');
}

try {
  const report = await syncCheatsheetMarkdown({ dryRun: !uploadRequested });
  console.log(JSON.stringify(report, null, 2));
  if (report.failed) process.exitCode = 1;
} finally {
  await closeDatabaseClient();
}
