import yauzl from "yauzl";

const signatures = {
  pdf: Buffer.from("%PDF-", "ascii"),
  ppt: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  pptx: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
};

export class DocumentValidationError extends Error {}

function invalid(message) {
  throw new DocumentValidationError(message);
}

const acceptedMimeTypes = {
  md: new Set(["text/markdown", "text/x-markdown", "text/plain", "application/octet-stream"]),
  pdf: new Set(["application/pdf", "application/octet-stream"]),
  ppt: new Set([
    "application/vnd.ms-powerpoint",
    "application/mspowerpoint",
    "application/x-mspowerpoint",
    "application/octet-stream",
  ]),
  pptx: new Set([
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/octet-stream",
  ]),
};

function hasZipPresentation(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zipFile) => {
      if (error || !zipFile) {
        reject(
          new DocumentValidationError("The PowerPoint file is corrupted or invalid."),
        );
        return;
      }

      let foundContentTypes = false;
      let foundPresentation = false;
      let expandedBytes = 0;
      let entryCount = 0;
      let settled = false;

      const finish = (valid, message) => {
        if (settled) return;
        settled = true;
        zipFile.close();
        if (valid) resolve();
        else reject(new DocumentValidationError(message));
      };

      zipFile.on("error", () =>
        finish(false, "The PowerPoint file is corrupted or invalid."),
      );
      zipFile.on("entry", (entry) => {
        entryCount += 1;
        expandedBytes += entry.uncompressedSize;
        if (
          entryCount > 1000 ||
          expandedBytes > 100 * 1024 * 1024 ||
          (entry.generalPurposeBitFlag & 1) !== 0
        ) {
          finish(false, "The PowerPoint archive exceeds safe processing limits.");
          return;
        }

        if (entry.fileName === "[Content_Types].xml") foundContentTypes = true;
        if (entry.fileName === "ppt/presentation.xml") foundPresentation = true;
        zipFile.readEntry();
      });
      zipFile.on("end", () => {
        finish(
          foundContentTypes && foundPresentation,
          "The file is not a valid PowerPoint presentation.",
        );
      });
      zipFile.readEntry();
    });
  });
}

function isValidMarkdown(buffer) {
  if (buffer.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return true;
  } catch {
    return false;
  }
}

export async function validateDocument(file) {
  const filename = file.originalname.replaceAll("\\", "/").split("/").pop() || "";
  const extension = filename.split(".").pop()?.toLowerCase();
  if (!extension || !Object.hasOwn(acceptedMimeTypes, extension)) {
    invalid("Unsupported file format. Choose .md, .pdf, .ppt or .pptx.");
  }
  if (filename === `.${extension}`) {
    invalid("Choose a filename with at least one character before its extension.");
  }

  const declaredMime = (file.mimetype || "").toLowerCase();
  if (declaredMime && !acceptedMimeTypes[extension].has(declaredMime)) {
    invalid("The file MIME type does not match its extension.");
  }

  const buffer = file.buffer;
  if (extension === "md") {
    if (!isValidMarkdown(buffer)) {
      invalid("The Markdown file is corrupted or is not valid UTF-8 text.");
    }
  } else if (extension === "pdf") {
    const header = buffer.subarray(0, 1024);
    const tail = buffer.subarray(Math.max(0, buffer.length - 2048));
    if (
      header.indexOf(signatures.pdf) === -1 ||
      tail.lastIndexOf(Buffer.from("%%EOF", "ascii")) === -1
    ) {
      invalid("The PDF file is corrupted or has an invalid signature.");
    }
  } else if (extension === "ppt") {
    if (!buffer.subarray(0, signatures.ppt.length).equals(signatures.ppt)) {
      invalid("The PowerPoint file has an invalid signature.");
    }
  } else {
    if (!buffer.subarray(0, signatures.pptx.length).equals(signatures.pptx)) {
      invalid("The PowerPoint file has an invalid ZIP signature.");
    }
    await hasZipPresentation(buffer);
  }

  return {
    extension,
    mimeType:
      extension === "md"
        ? "text/markdown"
        : extension === "pdf"
          ? "application/pdf"
          : extension === "ppt"
            ? "application/vnd.ms-powerpoint"
            : "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  };
}
