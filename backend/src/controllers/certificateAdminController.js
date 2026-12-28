import { randomUUID } from "node:crypto";
import {
  createCertificate,
  listAdminCertificates,
  updateCertificateStatus,
} from "../db/certificateRepository.js";
import cloudinary from "../config/cloudinary.js";
import {
  CertificateFileValidationError,
  validateCertificateFile,
} from "../utils/certificateFileValidation.js";

const verificationStatuses = new Set([
  "not_provided",
  "link_available",
  "manually_verified",
  "unavailable",
]);

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maxLength) {
    throw new TypeError(`${label} must be text no longer than ${maxLength} characters.`);
  }
  return value.trim();
}

function requiredText(value, label, maxLength) {
  const text = optionalText(value, label, maxLength);
  if (!text) throw new TypeError(`${label} is required.`);
  return text;
}

function validDate(value, label, required = false) {
  if ((value === undefined || value === null || value === "") && !required) {
    return null;
  }
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ||
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) !== value
  ) {
    throw new TypeError(`${label} must be a valid YYYY-MM-DD date.`);
  }
  return value;
}

function validUrl(value, label) {
  const text = optionalText(value, label, 2048);
  if (!text) return null;
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new TypeError(`${label} must be a valid HTTPS URL.`);
  }
  if (url.protocol !== "https:") {
    throw new TypeError(`${label} must be a valid HTTPS URL.`);
  }
  return url.toString();
}

function parseMetadata(value) {
  let metadata;
  try {
    metadata = JSON.parse(value);
  } catch {
    throw new TypeError("Certificate metadata must be valid JSON.");
  }
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new TypeError("Certificate metadata must be an object.");
  }

  const issueDate = validDate(metadata.issueDate, "Issue date", true);
  const doesNotExpire = metadata.doesNotExpire === true;
  const expiryDate = doesNotExpire
    ? null
    : validDate(metadata.expiryDate, "Expiry date");
  if (expiryDate && expiryDate < issueDate) {
    throw new TypeError("Expiry date cannot be earlier than the issue date.");
  }
  if (!Array.isArray(metadata.skills) || metadata.skills.length > 30) {
    throw new TypeError("Skills must be a list of no more than 30 items.");
  }
  const skills = metadata.skills.map((skill) => {
    if (typeof skill !== "string" || !skill.trim() || skill.trim().length > 80) {
      throw new TypeError("Each skill must contain 1 to 80 characters.");
    }
    return skill.trim();
  });
  const status = metadata.status ?? "draft";
  if (status !== "draft" && status !== "published") {
    throw new TypeError("Status must be draft or published.");
  }
  const verificationStatus = metadata.verificationStatus ?? "not_provided";
  if (!verificationStatuses.has(verificationStatus)) {
    throw new TypeError("Verification status is invalid.");
  }
  const displayOrder = metadata.displayOrder ?? 0;
  if (!Number.isSafeInteger(displayOrder) || displayOrder < 0 || displayOrder > 10000) {
    throw new TypeError("Display order must be an integer from 0 to 10000.");
  }

  return {
    title: requiredText(metadata.title, "Title", 256),
    issuer: requiredText(metadata.issuer, "Issuer", 256),
    description: optionalText(metadata.description, "Description", 5000),
    credentialId: optionalText(metadata.credentialId, "Credential ID", 256),
    credentialUrl: validUrl(metadata.credentialUrl, "Credential URL"),
    issueDate,
    expiryDate,
    doesNotExpire,
    skills,
    category: optionalText(metadata.category, "Category", 80),
    status,
    verificationStatus,
    isFeatured: metadata.isFeatured === true,
    displayOrder,
  };
}

function uploadCertificateAsset(file, id, validatedFile) {
  const filename = validatedFile.filename.replace(/[^\w.-]+/g, "-").slice(-180);
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "cyber_portfolio_certificates",
        public_id: `certificate-${id}`,
        filename_override: filename,
        resource_type: validatedFile.resourceType,
        type: "upload",
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error) reject(error);
        else if (!result?.secure_url || !result?.public_id) {
          reject(new Error("Cloudinary returned incomplete certificate file metadata."));
        } else resolve(result);
      },
    );
    stream.end(file.buffer);
  });
}

async function removeUploadedAsset(asset, resourceType) {
  if (!asset?.public_id) return;
  const result = await cloudinary.uploader.destroy(asset.public_id, {
    resource_type: resourceType,
    type: "upload",
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary did not clean up the failed certificate upload.");
  }
}

function logFailure(label, error) {
  console.error(`${label} (${error?.code || error?.http_code || error?.name || "unknown error"}).`);
}

export async function getAdminCertificates(req, res) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(limit)) {
    return res.status(400).json({ error: "page and limit must be integers." });
  }

  try {
    const result = await listAdminCertificates({ page, limit });
    res.set("Cache-Control", "no-store");
    return res.json(result);
  } catch (error) {
    if (error instanceof TypeError) {
      return res.status(400).json({ error: error.message });
    }
    logFailure("Admin certificate listing failed", error);
    return res.status(500).json({ error: "Unable to retrieve certificates." });
  }
}

export async function createAdminCertificate(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: "Choose a certificate PDF or image." });
  }

  let metadata;
  let validatedFile;
  try {
    metadata = parseMetadata(req.body.metadata);
    validatedFile = validateCertificateFile(req.file);
  } catch (error) {
    if (error instanceof TypeError || error instanceof CertificateFileValidationError) {
      return res.status(400).json({ error: error.message });
    }
    throw error;
  }

  const id = randomUUID();
  let uploadedAsset;
  try {
    uploadedAsset = await uploadCertificateAsset(req.file, id, validatedFile);
    const certificate = await createCertificate({
      id,
      ...metadata,
      certificateFileUrl: uploadedAsset.secure_url,
      certificateFileKey: `${validatedFile.resourceType}:${uploadedAsset.public_id}`,
      thumbnailUrl:
        validatedFile.resourceType === "image" ? uploadedAsset.secure_url : null,
    });
    if (!certificate) {
      throw new Error("Database did not return the saved certificate.");
    }
    res.set("Cache-Control", "no-store");
    return res.status(201).json(certificate);
  } catch (error) {
    if (uploadedAsset) {
      try {
        await removeUploadedAsset(uploadedAsset, validatedFile.resourceType);
      } catch (cleanupError) {
        logFailure("Failed certificate upload cleanup requires Cloudinary review", cleanupError);
      }
    }
    logFailure("Certificate creation failed", error);
    return res.status(500).json({ error: "Unable to save the certificate." });
  }
}

export async function updateAdminCertificateStatus(req, res) {
  if (!req.params.id || req.params.id.length > 128) {
    return res.status(400).json({ error: "Certificate ID is invalid." });
  }
  if (req.body?.status !== "draft" && req.body?.status !== "published") {
    return res.status(400).json({ error: "Status must be draft or published." });
  }

  try {
    const certificate = await updateCertificateStatus(req.params.id, req.body.status);
    if (!certificate) return res.status(404).json({ error: "Certificate not found." });
    res.set("Cache-Control", "no-store");
    return res.json(certificate);
  } catch (error) {
    logFailure("Certificate status update failed", error);
    return res.status(500).json({ error: "Unable to update certificate status." });
  }
}
