import {
  getPublishedCertificateById,
  listPublishedCertificateFacets,
  listPublishedCertificates,
} from "../db/certificateRepository.js";

function positiveInteger(value, fallback) {
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

export const getCertificates = async (req, res) => {
  const page = positiveInteger(req.query.page, 1);
  const limit = positiveInteger(req.query.limit, 20);
  if (!page || !limit || limit > 100) {
    return res.status(400).json({ error: "page and limit must be positive integers; limit cannot exceed 100." });
  }

  try {
    const result = await listPublishedCertificates({
      page,
      limit,
      search: typeof req.query.search === "string" ? req.query.search : "",
      issuer: typeof req.query.issuer === "string" ? req.query.issuer : "",
      category: typeof req.query.category === "string" ? req.query.category : "",
    });
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.json(result);
  } catch (error) {
    if (error instanceof TypeError) {
      return res.status(400).json({ error: error.message });
    }
    console.error(`Certificate listing failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve certificates." });
  }
};

export const getCertificate = async (req, res) => {
  if (!req.params.id || req.params.id.length > 128) {
    return res.status(400).json({ error: "Certificate ID is invalid." });
  }
  try {
    const certificate = await getPublishedCertificateById(req.params.id);
    if (!certificate) return res.status(404).json({ error: "Certificate not found." });
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.json(certificate);
  } catch (error) {
    console.error(`Certificate retrieval failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve the certificate." });
  }
};

export const getCertificateFacets = async (_req, res) => {
  try {
    const facets = await listPublishedCertificateFacets();
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.json(facets);
  } catch (error) {
    console.error(`Certificate facets failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve certificate categories." });
  }
};
