import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { closeDatabaseClient, getDatabaseClient } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { findAdministratorByEmail, replaceAdministratorPassword } from "../db/userRepository.js";
import { isValidEmail, normalizeEmail } from "../auth/email.js";
import { hashPassword, isValidPassword, passwordRequirements } from "../auth/password.js";
import { promptHiddenPassword } from "./passwordPrompt.js";

async function main() {
  const client = getDatabaseClient();
  await runMigrations(client);
  const prompts = createInterface({ input: stdin, output: stdout });

  try {
    const email = normalizeEmail(await prompts.question("Administrator email: "));
    if (!isValidEmail(email)) throw new Error("Enter a valid email address.");

    const administrator = await findAdministratorByEmail(email, client);
    if (!administrator) {
      throw new Error("No administrator matches that email address.");
    }

    const password = await promptHiddenPassword("New password (input hidden): ");
    const confirmation = await promptHiddenPassword("Confirm password (input hidden): ");
    if (!isValidPassword(password)) throw new Error(passwordRequirements);
    if (password !== confirmation) throw new Error("Passwords do not match.");

    const passwordHash = await hashPassword(password);
    await replaceAdministratorPassword(
      { userId: administrator.id, passwordHash },
      client,
    );
    console.log("Administrator password reset; all active sessions were revoked.");
  } finally {
    prompts.close();
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Administrator password reset failed.");
    process.exitCode = 1;
  })
  .finally(closeDatabaseClient);
