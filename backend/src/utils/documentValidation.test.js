import assert from "node:assert/strict";
import test from "node:test";
import {
  DocumentValidationError,
  validateDocument,
} from "./documentValidation.js";

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZip(entries) {
  const localRecords = [];
  const directoryRecords = [];
  let localOffset = 0;

  for (const [filename, value] of entries) {
    const name = Buffer.from(filename);
    const content = Buffer.from(value);
    const crc = crc32(content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(content.length, 18);
    local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(name.length, 26);
    localRecords.push(local, name, content);

    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0);
    directory.writeUInt16LE(20, 4);
    directory.writeUInt16LE(20, 6);
    directory.writeUInt32LE(crc, 16);
    directory.writeUInt32LE(content.length, 20);
    directory.writeUInt32LE(content.length, 24);
    directory.writeUInt16LE(name.length, 28);
    directory.writeUInt32LE(localOffset, 42);
    directoryRecords.push(directory, name);
    localOffset += local.length + name.length + content.length;
  }

  const directory = Buffer.concat(directoryRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([...localRecords, directory, end]);
}

function file(originalname, mimetype, buffer) {
  return { originalname, mimetype, buffer, size: buffer.length };
}

test("accepts valid UTF-8 Markdown and preserves the extension", async () => {
  const result = await validateDocument(
    file("notes.MD", "text/plain", Buffer.from("# Hello\n", "utf8")),
  );
  assert.equal(result.extension, "md");
  assert.equal(result.mimeType, "text/markdown");
});

test("rejects binary Markdown and unsupported extensions", async () => {
  await assert.rejects(
    validateDocument(file("bad.md", "text/plain", Buffer.from([0x00, 0xff]))),
    DocumentValidationError,
  );
  await assert.rejects(
    validateDocument(file("payload.exe", "application/octet-stream", Buffer.from("MZ"))),
    DocumentValidationError,
  );
});

test("checks PDF MIME type, header and EOF marker", async () => {
  const validPdf = Buffer.from("%PDF-1.7\nbody\n%%EOF");
  assert.equal(
    (await validateDocument(file("report.pdf", "application/pdf", validPdf)))
      .extension,
    "pdf",
  );
  await assert.rejects(
    validateDocument(file("report.pdf", "text/plain", validPdf)),
    DocumentValidationError,
  );
  await assert.rejects(
    validateDocument(
      file("broken.pdf", "application/pdf", Buffer.from("not a PDF")),
    ),
    DocumentValidationError,
  );
});

test("validates legacy PowerPoint and Office Open XML signatures", async () => {
  const oldPowerPoint = Buffer.from([
    0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00,
  ]);
  assert.equal(
    (
      await validateDocument(
        file("deck.ppt", "application/vnd.ms-powerpoint", oldPowerPoint),
      )
    ).extension,
    "ppt",
  );

  const pptx = createZip([
    ["[Content_Types].xml", "<Types/>"],
    ["ppt/presentation.xml", "<presentation/>"],
  ]);
  assert.equal(
    (
      await validateDocument(
        file(
          "deck.pptx",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          pptx,
        )
      )
    ).extension,
    "pptx",
  );
  await assert.rejects(
    validateDocument(
      file("deck.pptx", "application/octet-stream", Buffer.from("PK\u0003\u0004broken")),
    ),
    DocumentValidationError,
  );
});
