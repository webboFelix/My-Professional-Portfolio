import dotenv from "dotenv";
import { createClient } from "@libsql/client";
import { getSecret } from "../config/secrets.js";

dotenv.config();

let sharedClient;

export function createDatabaseClient({
  url = getSecret("turso_database_url", { required: true }),
  authToken = getSecret("turso_auth_token", { required: false }),
} = {}) {
  if (!url) {
    throw new Error("TURSO_DATABASE_URL must be configured before starting the API.");
  }
  if (
    /^(libsql|https|wss):\/\//i.test(url) &&
    !authToken
  ) {
    throw new Error("TURSO_AUTH_TOKEN is required for a remote database.");
  }

  return createClient({ url, authToken });
}

export function getDatabaseClient() {
  if (!sharedClient) sharedClient = createDatabaseClient();
  return sharedClient;
}

export async function closeDatabaseClient() {
  if (!sharedClient) return;
  await sharedClient.close();
  sharedClient = undefined;
}
