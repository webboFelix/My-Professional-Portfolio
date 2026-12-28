import { countRecords } from "../db/contentRepository.js";

export const getStats = async (req, res) => {
  try {
    const collections = ["posts", "labs", "projects", "videos", "contacts"];
    const counts = await Promise.all(collections.map((col) => countRecords(col)));
    const stats = Object.fromEntries(
      collections.map((collection, index) => [collection, counts[index]]),
    );
    res.json(stats);
  } catch (err) {
    console.error(`Retrieve stats failed (${err?.code || err?.name || "unknown error"}).`);
    res.status(500).json({ error: "Unable to retrieve statistics." });
  }
};
