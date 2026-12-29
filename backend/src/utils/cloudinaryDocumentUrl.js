import path from "node:path";
import cloudinary from "../config/cloudinary.js";
import { getSecret } from "../config/secrets.js";

const deliveryTypes = new Set(["upload", "private", "authenticated"]);

export function parseCloudinaryRawUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("Invalid stored Cloudinary document URL.");
  }

  const cloudName = getSecret("cloudinary_cloud_name");
  if (
    url.protocol !== "https:" ||
    url.hostname !== "res.cloudinary.com" ||
    !cloudName
  ) {
    throw new TypeError("Document URL is not from the configured Cloudinary account.");
  }

  const segments = url.pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  if (segments[0] !== cloudName) {
    throw new TypeError("Document URL is not from the configured Cloudinary account.");
  }
  if (segments[1] !== "raw") {
    throw new TypeError("Document URL is not a Cloudinary raw asset.");
  }

  const deliveryType = segments[2];
  if (!deliveryTypes.has(deliveryType)) {
    throw new TypeError("Unsupported Cloudinary document delivery type.");
  }
  const assetPath = segments.slice(3).filter((part) => !/^v\d+$/.test(part)).join("/");
  const extension = path.posix.extname(assetPath).slice(1).toLowerCase();
  const publicId = assetPath.slice(0, -(extension.length + 1));
  if (!assetPath || !extension || !publicId || publicId.startsWith("/")) {
    throw new TypeError("Cloudinary document URL does not contain a valid asset path.");
  }

  return {
    deliveryType,
    extension,
    publicId,
    publicIdWithExtension: assetPath,
  };
}

export function cloudinaryDocumentDeliveryUrl(value, { attachment = false } = {}) {
  const asset = parseCloudinaryRawUrl(value);
  if (asset.deliveryType === "upload") return value;

  const expiresAt = Math.floor(Date.now() / 1000) + 60;
  return cloudinary.utils.private_download_url(
    asset.publicId,
    asset.extension,
    {
      resource_type: "raw",
      type: asset.deliveryType,
      expires_at: expiresAt,
      attachment,
    },
  );
}

export async function deleteCloudinaryRawAsset(value) {
  const asset = parseCloudinaryRawUrl(value);
  const result = await cloudinary.uploader.destroy(asset.publicIdWithExtension, {
    resource_type: "raw",
    type: asset.deliveryType,
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary did not delete the document asset.");
  }
}
