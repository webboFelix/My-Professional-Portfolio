import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  createDocumentMetadata,
  deleteDocumentMetadata,
  getDocumentMetadata,
  listDocumentMetadata,
  updateDocumentMetadata,
} from "../db/documentRepository.js";
import cloudinary from "../config/cloudinary.js";
import { convertPresentationToPdf } from "../utils/convertPresentation.js";
import {
  DocumentValidationError,
  validateDocument,
} from "../utils/documentValidation.js";
import {
  cloudinaryDocumentDeliveryUrl,
  deleteCloudinaryRawAsset,
} from "../utils/cloudinaryDocumentUrl.js";

function uploadRaw(file, publicId, filenameOverride, { folder, type }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        filename_override: filenameOverride,
        resource_type: "raw",
        type,
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error) reject(error);
        else if (!result?.secure_url) reject(new Error("Cloudinary returned no secure URL."));
        else resolve(result);
      },
    );
    stream.end(file.buffer);
  });
}

function uploadImageBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "cyber_portfolio_images", resource_type: "image" },
      (error, result) => {
        if (error) reject(error);
        else if (!result?.secure_url) reject(new Error("Cloudinary returned no secure image URL."));
        else resolve(result);
      },
    );
    stream.end(buffer);
  });
}

function uploadVideoBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "cyber_portfolio_videos", resource_type: "video" },
      (error, result) => {
        if (error) reject(error);
        else if (!result?.secure_url) reject(new Error("Cloudinary returned no secure video URL."));
        else resolve(result);
      },
    );
    stream.end(buffer);
  });
}

function displayName(originalname, extension) {
  const filename = path.basename(originalname.replaceAll("\\", "/"));
  const basename = filename.slice(0, -(extension.length + 1));
  const maxBasenameLength = 512 - extension.length - 1;
  return `${basename.slice(0, maxBasenameLength)}.${extension}`;
}

function documentResponse(row) {
  const id = row.id;
  return {
    id,
    title: row.title,
    originalName: row.original_name,
    extension: row.extension,
    mimeType: row.mime_type,
    size: Number(row.size),
    url: `/api/upload/documents/${encodeURIComponent(id)}/preview`,
    downloadUrl: `/api/upload/documents/${encodeURIComponent(id)}/download`,
    previewUrl: `/api/upload/documents/${encodeURIComponent(id)}/preview`,
    description: row.description,
    uploadedAt: row.uploaded_at,
    modifiedAt: row.modified_at,
  };
}

async function storeDocument(file) {
  const { extension, mimeType } = await validateDocument(file);
  const id = randomUUID();
  const originalName = displayName(file.originalname, extension);
  const title = originalName.slice(0, -(extension.length + 1)).slice(0, 256);
  const uploadedAt = new Date().toISOString();
  const originalPublicId = `document-${id}`;
  let original;
  let preview;

  try {
    original = await uploadRaw(file, originalPublicId, originalName, {
      folder: "cyber_portfolio_documents",
      type: "authenticated",
    });

    if (extension === "ppt" || extension === "pptx") {
      const pdf = await convertPresentationToPdf(file.buffer, extension);
      const previewFile = { buffer: pdf };
      preview = await uploadRaw(
        previewFile,
        `preview-${id}`,
        `${title}.pdf`,
        {
          folder: "cyber_portfolio_documents",
          type: "authenticated",
        },
      );
    }

    const document = await createDocumentMetadata({
      id,
      title,
      originalName,
      extension,
      mimeType,
      size: file.size,
      cloudinaryUrl: original.secure_url,
      cloudinaryPublicId: original.public_id,
      previewUrl: preview?.secure_url || null,
      previewPublicId: preview?.public_id || null,
      description: "",
      uploadedAt,
      modifiedAt: uploadedAt,
      createdAt: uploadedAt,
      updatedAt: uploadedAt,
    });
    if (!document) throw new Error("Turso did not return the saved document.");
    return documentResponse(document);
  } catch (error) {
    for (const uploaded of [preview, original]) {
      if (!uploaded?.secure_url) continue;
      try {
        await deleteCloudinaryRawAsset(uploaded.secure_url);
      } catch {
        console.error("A failed document upload left an asset requiring Cloudinary cleanup.");
      }
    }
    throw error;
  }
}

async function storePublicWriteup(file) {
  const { extension } = await validateDocument(file);
  const id = randomUUID();
  const filename = displayName(file.originalname, extension);
  let original;
  let preview;

  try {
    original = await uploadRaw(file, `writeup-${id}`, filename, {
      folder: "cyber_portfolio_writeups",
      type: "upload",
    });
    if (extension === "ppt" || extension === "pptx") {
      const pdf = await convertPresentationToPdf(file.buffer, extension);
      preview = await uploadRaw(
        { buffer: pdf },
        `writeup-preview-${id}`,
        `${path.basename(filename, path.extname(filename))}.pdf`,
        {
          folder: "cyber_portfolio_writeups",
          type: "upload",
        },
      );
    }
    return {
      url: original.secure_url,
      publicId: original.public_id,
      previewUrl: preview?.secure_url || original.secure_url,
      extension,
      size: file.size,
    };
  } catch (error) {
    for (const uploaded of [preview, original]) {
      if (!uploaded?.secure_url) continue;
      try {
        await deleteCloudinaryRawAsset(uploaded.secure_url);
      } catch {
        console.error("A failed write-up upload left an asset requiring Cloudinary cleanup.");
      }
    }
    throw error;
  }
}

export const uploadImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    const result = await uploadImageBuffer(req.file.buffer);
    return res.json({ url: result.secure_url, publicId: result.public_id });
  } catch (error) {
    console.error(`Image upload failed (${error?.http_code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to upload the image." });
  }
};

export const uploadVideo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No video uploaded." });
    const result = await uploadVideoBuffer(req.file.buffer);
    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
      duration: result.duration,
    });
  } catch (error) {
    console.error(`Video upload failed (${error?.http_code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to upload the video." });
  }
};

export const uploadMarkdown = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    const { extension } = await validateDocument(req.file);
    if (extension !== "md") {
      return res.status(400).json({ error: "Only .md (Markdown) files are allowed." });
    }
    const result = await storePublicWriteup(req.file);
    return res.json({ url: result.url, publicId: result.publicId });
  } catch (error) {
    return respondDocumentError(res, error, "Markdown upload");
  }
};

export const uploadWriteup = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    const result = await storePublicWriteup(req.file);
    return res.json(result);
  } catch (error) {
    return respondDocumentError(res, error, "Write-up upload");
  }
};

export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    const document = await storeDocument(req.file);
    return res.status(201).json(document);
  } catch (error) {
    return respondDocumentError(res, error, "Document upload");
  }
};

function respondDocumentError(res, error, operation) {
  if (error instanceof DocumentValidationError) {
    return res.status(400).json({ error: error.message });
  }
  console.error(`${operation} failed (${error?.http_code || error?.code || error?.name || "unknown error"}).`);
  return res.status(500).json({
    error: "Unable to store the document. Verify Cloudinary and LibreOffice configuration.",
  });
}

export const getDocuments = async (req, res) => {
  try {
    res.set("Cache-Control", "private, no-store");
    return res.json((await listDocumentMetadata()).map(documentResponse));
  } catch (error) {
    console.error(`Document listing failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve documents." });
  }
};

export const updateDocument = async (req, res) => {
  const { title, description } = req.body;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 256 ||
    (description !== undefined &&
      (typeof description !== "string" || description.length > 2000))
  ) {
    return res.status(400).json({
      error: "Title is required (up to 256 characters); description must be under 2000 characters.",
    });
  }

  try {
    const current = await getDocumentMetadata(req.params.id);
    if (!current) return res.status(404).json({ error: "Document not found." });
    const modifiedAt = new Date().toISOString();
    const updated = await updateDocumentMetadata(req.params.id, {
      title: title.trim(),
      description: description?.trim() ?? current.description,
      modifiedAt,
    });
    if (!updated) {
      return res.status(404).json({ error: "Document not found." });
    }
    return res.json(documentResponse(updated));
  } catch (error) {
    console.error(`Document update failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to update document." });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const document = await getDocumentMetadata(req.params.id);
    if (!document) return res.status(404).json({ error: "Document not found." });

    const assetUrls = [
      document.cloudinary_url,
      document.preview_url,
    ].filter((url, index, urls) => url && urls.indexOf(url) === index);
    for (const url of assetUrls) await deleteCloudinaryRawAsset(url);

    if (!(await deleteDocumentMetadata(req.params.id))) {
      return res.status(404).json({ error: "Document not found." });
    }
    return res.status(204).end();
  } catch (error) {
    console.error(`Document deletion failed (${error?.http_code || error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to delete document." });
  }
};

export const deliverDocument = async (req, res) => {
  try {
    const document = await getDocumentMetadata(req.params.id);
    if (!document) {
      return res.status(404).json({ error: "Document not found." });
    }

    const isDownload = req.params.action === "download";
    if (!isDownload && req.params.action !== "preview") {
      return res.status(404).json({ error: "Document not found." });
    }
    if (
      !isDownload &&
      ["ppt", "pptx"].includes(document.extension) &&
      !document.preview_url
    ) {
      return res.status(409).json({ error: "A PDF preview is unavailable for this presentation." });
    }

    const url = cloudinaryDocumentDeliveryUrl(
      isDownload ? document.cloudinary_url : document.preview_url || document.cloudinary_url,
      { attachment: isDownload },
    );
    res.set({
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    });
    return res.redirect(302, url);
  } catch (error) {
    console.error(`Document delivery failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(500).json({ error: "Unable to retrieve the document." });
  }
};
