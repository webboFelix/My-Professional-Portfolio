import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import {
  createDocumentMetadata,
  deleteDocumentMetadata,
  getDocumentMetadata,
  listDocumentMetadata,
  updateDocumentMetadata,
} from "./documentRepository.js";
import { runMigrations } from "./migrate.js";

test("document metadata stores Cloudinary URLs without binary fields", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    await runMigrations(client);
    const now = "2026-03-01T00:00:00.000Z";
    const document = await createDocumentMetadata(
      {
        id: "document-1",
        title: "Presentation",
        originalName: "presentation.pptx",
        extension: "pptx",
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        size: 1024,
        cloudinaryUrl: "https://res.cloudinary.com/example/raw/authenticated/presentation.pptx",
        cloudinaryPublicId: "documents/presentation",
        previewUrl: "https://res.cloudinary.com/example/raw/authenticated/presentation.pdf",
        previewPublicId: "documents/presentation-preview",
        description: "",
        uploadedAt: now,
        modifiedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      client,
    );

    assert.equal(document.cloudinary_url, "https://res.cloudinary.com/example/raw/authenticated/presentation.pptx");
    assert.equal(document.preview_url, "https://res.cloudinary.com/example/raw/authenticated/presentation.pdf");
    assert.equal(document.cloudinary_public_id, "documents/presentation");
    assert.equal(document.preview_public_id, "documents/presentation-preview");
    assert.equal(Object.hasOwn(document, "file_contents"), false);
    assert.equal((await listDocumentMetadata(client)).length, 1);
    const updatedAt = "2026-03-02T00:00:00.000Z";
    const updated = await updateDocumentMetadata(
      "document-1",
      { title: "Updated", description: "Test", modifiedAt: updatedAt },
      client,
    );
    assert.equal(updated.title, "Updated");
    assert.equal((await getDocumentMetadata("document-1", client)).description, "Test");
    assert.equal(await deleteDocumentMetadata("document-1", client), true);
    assert.equal(await deleteDocumentMetadata("document-1", client), false);
  } finally {
    await client.close();
  }
});
