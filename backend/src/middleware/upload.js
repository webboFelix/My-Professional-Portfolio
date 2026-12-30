import multer from "multer";

const storage = multer.memoryStorage();
const configuredDocumentLimit = Number(process.env.DOCUMENT_MAX_FILE_SIZE_MB);
const documentLimitMb =
  Number.isFinite(configuredDocumentLimit) && configuredDocumentLimit > 0
    ? configuredDocumentLimit
    : 25;
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for videos, 10MB for images
});

export const documentUpload = multer({
  storage,
  limits: {
    fileSize: documentLimitMb * 1024 * 1024,
    files: 1,
  },
});

export const cheatsheetMarkdownUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

const configuredCertificateLimit = Number(process.env.CERTIFICATE_MAX_FILE_SIZE_MB);
const certificateLimitMb =
  Number.isFinite(configuredCertificateLimit) && configuredCertificateLimit > 0
    ? Math.min(configuredCertificateLimit, 20)
    : 10;

export const certificateUpload = multer({
  storage,
  limits: {
    fileSize: certificateLimitMb * 1024 * 1024,
    files: 1,
  },
});

export default upload;
