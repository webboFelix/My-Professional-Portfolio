export function normalizeDate(date) {
  if (!date) throw new TypeError("date is required.");
  if (typeof date !== "string") {
    throw new TypeError("date must be a valid ISO date string.");
  }
  const parsed = new Date(
    date.includes("T") ? date : `${date}T00:00:00.000Z`,
  );
  if (Number.isNaN(parsed.getTime())) {
    throw new TypeError("date must be a valid ISO date string.");
  }
  return parsed.toISOString();
}

export function parseTags(tags) {
  if (Array.isArray(tags)) return tags;
  if (typeof tags === "string") {
    try {
      const parsed = JSON.parse(tags);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }
  return [];
}
