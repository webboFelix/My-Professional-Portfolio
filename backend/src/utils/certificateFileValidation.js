import path from "node:path";

const fileTypes = {
  pdf: {
    resourceType: "raw",
    mimeType: "application/pdf",
    acceptedMimeTypes: new Set(["application/pdf", "application/octet-stream"]),
  },
  png: {
    resourceType: "image",
    mimeType: "image/png",
    acceptedMimeTypes: new Set(["image/png", "application/octet-stream"]),
  },
  jpg: {
    resourceType: "image",
    mimeType: "image/jpeg",
    acceptedMimeTypes: new Set(["image/jpeg", "application/octet-stream"]),
  },
  jpeg: {
    resourceType: "image",
    mimeType: "image/jpeg",
    acceptedMimeTypes: new Set(["image/jpeg", "application/octet-stream"]),
  },
  webp: {
    resourceType: "image",
    mimeType: "image/webp",
    acceptedMimeTypes: new Set(["image/webp", "application/octet-stream"]),
  },
};

export class CertificateFileValidationError extends Error {}

export function validateCertificateFile(file) {
  if (!file?.buffer?.length) {
    throw new CertificateFileValidationError("Choose a non-empty PDF or image file.");
  }

  const filename = path.basename(String(file.originalname || "").replaceAll("\\", "/"));
  const extension = path.extname(filename).slice(1).toLowerCase();
  const definition = fileTypes[extension];
  if (!definition || filename.length <= extension.length + 1) {
    throw new CertificateFileValidationError(
      "Unsupported certificate file. Choose a PDF, PNG, JPG or WebP file.",
    );
  }

  const declaredMime = String(file.mimetype || "").toLowerCase();
  if (declaredMime && !definition.acceptedMimeTypes.has(declaredMime)) {
    throw new CertificateFileValidationError("The file type does not match its extension.");
  }

  const buffer = file.buffer;
  let validSignature = false;
  if (extension === "pdf") {
    validSignature =
      buffer.subarray(0, 1024).indexOf(Buffer.from("%PDF-", "ascii")) !== -1 &&
      buffer
        .subarray(Math.max(0, buffer.length - 2048))
        .lastIndexOf(Buffer.from("%%EOF", "ascii")) !== -1;
  } else if (extension === "png") {
    validSignature = buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  } else if (extension === "jpg" || extension === "jpeg") {
    validSignature =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  } else {
    validSignature =
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }

  if (!validSignature) {
    throw new CertificateFileValidationError(
      "The certificate file content does not match a valid PDF or image signature.",
    );
  }

  return {
    filename,
    extension,
    mimeType: definition.mimeType,
    resourceType: definition.resourceType,
  };
}
