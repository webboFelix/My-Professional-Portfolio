import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { runMigrations } from "./migrate.js";

test("migrations apply once and enforce document metadata constraints", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    assert.deepEqual(await runMigrations(client), [
      "0001_initial_schema.sql",
      "0002_preserve_document_ids_and_video_duration.sql",
      "0003_certificates.sql",
    ]);
    assert.deepEqual(await runMigrations(client), []);

    await client.execute({
      sql: `INSERT INTO documents (
        id, title, original_name, extension, mime_type, size, cloudinary_url,
        uploaded_at, modified_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "document-1",
        "Portfolio",
        "portfolio.pdf",
        "pdf",
        "application/pdf",
        128,
        "https://res.cloudinary.com/example/raw/upload/portfolio.pdf",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
      ],
    });

    const stored = await client.execute(
      "SELECT cloudinary_url, cloudinary_public_id, preview_public_id, size FROM documents WHERE id = ?",
      ["document-1"],
    );
    assert.equal(
      stored.rows[0].cloudinary_url,
      "https://res.cloudinary.com/example/raw/upload/portfolio.pdf",
    );
    assert.equal(stored.rows[0].cloudinary_public_id, null);
    assert.equal(stored.rows[0].preview_public_id, null);
    assert.equal(stored.rows[0].size, 128);

    await client.execute({
      sql: `INSERT INTO videos (
        id, title, slug, description, cloudinary_url, cloudinary_public_id,
        duration, date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "video-1",
        "Video",
        "video",
        "Description",
        "https://res.cloudinary.com/example/video/upload/video.mp4",
        "video",
        12.75,
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
      ],
    });
    const storedVideo = await client.execute(
      "SELECT duration, typeof(duration) AS duration_type FROM videos WHERE id = ?",
      ["video-1"],
    );
    assert.equal(storedVideo.rows[0].duration, 12.75);
    assert.equal(storedVideo.rows[0].duration_type, "real");

    await assert.rejects(
      client.execute({
        sql: `INSERT INTO documents (
          id, title, original_name, extension, mime_type, size, cloudinary_url,
          uploaded_at, modified_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          "invalid",
          "Invalid",
          "invalid.exe",
          "exe",
          "application/octet-stream",
          1,
          "https://res.cloudinary.com/example/raw/upload/invalid.exe",
          "2026-01-01T00:00:00.000Z",
          "2026-01-01T00:00:00.000Z",
          "2026-01-01T00:00:00.000Z",
          "2026-01-01T00:00:00.000Z",
        ],
      }),
    );
  } finally {
    await client.close();
  }
});
