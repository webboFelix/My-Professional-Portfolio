import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { closeDatabaseClient, getDatabaseClient } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import {
  createInitialAdministrator,
  hasAdministrator,
} from "../db/userRepository.js";
import { isValidEmail, normalizeEmail } from "../auth/email.js";
import { hashPassword, isValidPassword, passwordRequirements } from "../auth/password.js";
import { promptHiddenPassword } from "./passwordPrompt.js";

const existingAdministratorMessage =
  "An administrator already exists. Use `npm run admin:password-reset` from a trusted backend environment to reset its password; this revokes all active sessions.";

async function main() {
  const client = getDatabaseClient();
  await runMigrations(client);
  if (await hasAdministrator(client)) {
    throw new Error(existingAdministratorMessage);
  }

  const prompts = createInterface({ input: stdin, output: stdout });
  try {
    const email = normalizeEmail(await prompts.question("Administrator email: "));
    if (!isValidEmail(email)) {
      throw new Error("Enter a valid email address.");
    }

    const fullName = (await prompts.question("Administrator full name: ")).trim();
    if (!fullName || fullName.length > 160) {
      throw new Error("Full name must contain between 1 and 160 characters.");
    }

    const password = await promptHiddenPassword("Password (input hidden): ");
    const confirmation = await promptHiddenPassword("Confirm password (input hidden): ");
    if (!isValidPassword(password)) {
      throw new Error(passwordRequirements);
    }
    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await hashPassword(password);
    const created = await createInitialAdministrator(
      { id: randomUUID(), email, fullName, passwordHash },
      client,
    );
    if (!created) throw new Error(existingAdministratorMessage);

    console.log("Initial administrator created.");
  } finally {
    prompts.close();
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Administrator creation failed.");
    process.exitCode = 1;
  })
  .finally(closeDatabaseClient);
