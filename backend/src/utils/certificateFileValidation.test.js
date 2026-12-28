import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CertificateFileValidationError,
  validateCertificateFile,
} from "./certificateFileValidation.js";

test("accepts supported certificate files only when signatures match", () => {
  const pdf = Buffer.from("%PDF-1.7\ncertificate\n%%EOF", "ascii");
  assert.equal(
    validateCertificateFile({
      originalname: "credential.pdf",
      mimetype: "application/pdf",
      buffer: pdf,
    }).resourceType,
    "raw",
  );

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(
    validateCertificateFile({
      originalname: "credential.png",
      mimetype: "image/png",
      buffer: png,
    }).mimeType,
    "image/png",
  );
});

test("rejects mismatched, unsupported, and empty certificate uploads", () => {
  for (const file of [
    { originalname: "certificate.pdf", mimetype: "application/pdf", buffer: Buffer.from("no") },
    { originalname: "certificate.exe", mimetype: "application/octet-stream", buffer: Buffer.from("no") },
    { originalname: "certificate.jpg", mimetype: "image/png", buffer: Buffer.from("no") },
    { originalname: "certificate.png", mimetype: "image/png", buffer: Buffer.alloc(0) },
  ]) {
    assert.throws(() => validateCertificateFile(file), CertificateFileValidationError);
  }
});
