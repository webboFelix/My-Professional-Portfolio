export function respondWithApiError(res, error, operation) {
  if (error instanceof TypeError) {
    return res.status(400).json({ error: error.message });
  }

  const code = error?.code || error?.cause?.code;
  if (typeof code === "string" && code.startsWith("SQLITE_CONSTRAINT_UNIQUE")) {
    return res.status(409).json({ error: "A record with that unique value already exists." });
  }

  console.error(`${operation} failed (${code || error?.name || "unknown error"}).`);
  return res.status(500).json({ error: `Unable to ${operation}.` });
}
