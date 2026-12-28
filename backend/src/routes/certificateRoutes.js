import express from "express";
import {
  getCertificate,
  getCertificateFacets,
  getCertificates,
} from "../controllers/certificateController.js";
import {
  createAdminCertificate,
  getAdminCertificates,
  updateAdminCertificateStatus,
} from "../controllers/certificateAdminController.js";
import { requireCertificateAdmin } from "../middleware/certificateAdminAuth.js";
import { certificateUpload } from "../middleware/upload.js";
import rateLimit from "express-rate-limit";

const router = express.Router();
const certificateAdminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Certificate management request limit reached. Try again later." },
});
const certificateUploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Certificate upload limit reached. Try again later." },
});

router.get("/admin", certificateAdminRateLimit, requireCertificateAdmin, getAdminCertificates);
router.post(
  "/admin",
  certificateUploadRateLimit,
  requireCertificateAdmin,
  certificateUpload.single("file"),
  createAdminCertificate,
);
router.patch(
  "/admin/:id/status",
  certificateAdminRateLimit,
  requireCertificateAdmin,
  updateAdminCertificateStatus,
);
router.get("/categories", getCertificateFacets);
router.get("/", getCertificates);
router.get("/:id", getCertificate);
router.use((error, _req, res, next) => {
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: `Certificate files must be ${process.env.CERTIFICATE_MAX_FILE_SIZE_MB || 10} MB or smaller.`,
    });
  }
  if (error?.name === "MulterError") {
    return res.status(400).json({ error: "Unable to process the certificate file." });
  }
  return next(error);
});
export default router;
