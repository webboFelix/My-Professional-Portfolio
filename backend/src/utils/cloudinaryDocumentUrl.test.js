import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCloudinaryRawUrl } from "./cloudinaryDocumentUrl.js";

test("parses Cloudinary raw URLs into delivery type and file extension", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "portfolio";

  assert.deepEqual(
    parseCloudinaryRawUrl(
      "https://res.cloudinary.com/portfolio/raw/authenticated/v1234567890/documents/report.pdf",
    ),
    {
      deliveryType: "authenticated",
      extension: "pdf",
      publicId: "documents/report",
      publicIdWithExtension: "documents/report.pdf",
    },
  );
});

test("rejects URLs that do not belong to the configured Cloudinary account", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "portfolio";

  assert.throws(
    () =>
      parseCloudinaryRawUrl(
        "https://res.cloudinary.com/other/raw/upload/v1/documents/report.pdf",
      ),
    /configured Cloudinary account/,
  );
});
