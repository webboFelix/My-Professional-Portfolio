import {
  countPublicRecords,
  getPublicRecordById,
  listPublicCategories,
  listRecordPage,
} from "../db/contentRepository.js";
import { countPublishedCertificates } from "../db/certificateRepository.js";

const publicCollections = new Set(["projects", "labs", "posts", "videos"]);

function positiveInteger(value, fallback) {
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function setPublicCache(res) {
  res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
}

export const getPublicPortfolioPage = async (req, res) => {
  const { collection } = req.params;
  if (!publicCollections.has(collection)) {
    return res.status(404).json({ error: "Portfolio collection not found." });
  }

  const page = positiveInteger(req.query.page, 1);
  const limit = positiveInteger(req.query.limit, 20);
  if (!page || !limit || limit > 100) {
    return res.status(400).json({ error: "page and limit must be positive integers; limit cannot exceed 100." });
  }

  try {
    const result = await listRecordPage(collection, {
      page,
      limit,
      search: typeof req.query.search === "string" ? req.query.search : "",
      category: typeof req.query.category === "string" ? req.query.category : "",
    });
    setPublicCache(res);
    return res.json(result);
  } catch (error) {
    if (error instanceof TypeError) {
      return res.status(error.message.includes("Category filtering") ? 422 : 400)
        .json({ error: error.message });
    }
    console.error(`Portfolio listing failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve portfolio content." });
  }
};

export const getPublicPortfolioCategories = async (req, res) => {
  const { collection } = req.params;
  if (!publicCollections.has(collection)) {
    return res.status(404).json({ error: "Portfolio collection not found." });
  }
  try {
    const categories = await listPublicCategories(collection);
    setPublicCache(res);
    return res.json({ categories });
  } catch (error) {
    console.error(`Portfolio categories failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve portfolio categories." });
  }
};

export const getPublicPortfolioRecord = async (req, res) => {
  const { collection, id } = req.params;
  if (!publicCollections.has(collection)) {
    return res.status(404).json({ error: "Portfolio record not found." });
  }
  if (!id || id.length > 128) {
    return res.status(400).json({ error: "Portfolio record ID is invalid." });
  }

  try {
    const record = await getPublicRecordById(collection, id);
    if (!record) return res.status(404).json({ error: "Portfolio record not found." });
    setPublicCache(res);
    return res.json(record);
  } catch (error) {
    console.error(`Portfolio retrieval failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve portfolio content." });
  }
};

export const getPublicPortfolioStats = async (_req, res) => {
  try {
    const [projects, labs, posts, videos, certifications] = await Promise.all([
      countPublicRecords("projects"),
      countPublicRecords("labs"),
      countPublicRecords("posts"),
      countPublicRecords("videos"),
      countPublishedCertificates(),
    ]);
    setPublicCache(res);
    return res.json({ projects, labs, posts, videos, certifications });
  } catch (error) {
    console.error(`Public portfolio stats failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve portfolio statistics." });
  }
};
