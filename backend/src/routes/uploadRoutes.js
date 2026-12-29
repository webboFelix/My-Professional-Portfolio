import express from "express";
import rateLimit from "express-rate-limit";
import {
  uploadImage,
  uploadVideo,
  uploadMarkdown,
  uploadWriteup,
  uploadDocument,
  getDocuments,
  deleteDocument,
  updateDocument,
  deliverDocument,
} from "../controllers/uploadController.js";
import upload, { documentUpload } from "../middleware/upload.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();
const documentUploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Upload limit reached. Try again later." },
});

const handleDocumentUploadError = (error, req, res, next) => {
  if (error?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: `File exceeds the ${process.env.DOCUMENT_MAX_FILE_SIZE_MB || 25} MB upload limit.`,
    });
  }
  if (error?.name === "MulterError") {
    return res.status(400).json({ error: "Unable to process the uploaded file." });
  }
  return next(error);
};

router.post("/image", requireAdministrator, upload.single("image"), uploadImage);
router.post("/video", requireAdministrator, upload.single("video"), uploadVideo);
router.post("/markdown", requireAdministrator, upload.single("markdown"), uploadMarkdown);
router.post("/writeup", requireAdministrator, documentUpload.single("file"), uploadWriteup);
router.get("/documents", requireAdministrator, getDocuments);
router.post(
  "/documents",
  requireAdministrator,
  documentUploadRateLimit,
  documentUpload.single("file"),
  uploadDocument,
);
router.get("/documents/:id/:action", requireAdministrator, deliverDocument);
router.put("/documents/:id", requireAdministrator, updateDocument);
router.delete("/documents/:id", requireAdministrator, deleteDocument);
router.use(handleDocumentUploadError);

export default router;
