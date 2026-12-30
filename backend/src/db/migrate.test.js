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
      "0004_administrator_auth.sql",
      "0005_cheatsheets.sql",
      "0006_cheatsheet_markdown_storage.sql",
      "0007_cheatsheet_upload_recovery.sql",
    ]);
    assert.deepEqual(await runMigrations(client), []);
    const uploadColumns = await client.execute("PRAGMA table_info(cheatsheet_documents)");
    assert.ok(uploadColumns.rows.some((column) => column.name === "pending_content_hash"));
    assert.ok(uploadColumns.rows.some((column) => column.name === "pending_file_size"));
    assert.ok(uploadColumns.rows.some((column) => column.name === "pending_version"));
    assert.ok(uploadColumns.rows.some((column) => column.name === "pending_public_id"));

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

    await client.execute({
      sql: `INSERT INTO cheatsheet_disciplines (
        id, slug, title, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?)`,
      args: [
        "discipline-1",
        "linux",
        "Linux",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
      ],
    });
    await client.execute({
      sql: `INSERT INTO cheatsheet_sections (
        id, discipline_id, slug, title, kind, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "section-1",
        "discipline-1",
        "host-baseline",
        "Host baseline",
        "command",
        "2026-01-01T00:00:00.000Z",
        "2026-01-01T00:00:00.000Z",
      ],
    });
    await assert.rejects(
      client.execute({
        sql: `INSERT INTO cheatsheet_sections (
          id, discipline_id, slug, title, kind, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          "invalid-section",
          "missing-discipline",
          "orphan",
          "Orphan",
          "command",
          "2026-01-01T00:00:00.000Z",
          "2026-01-01T00:00:00.000Z",
        ],
      }),
    );

    const now = "2026-01-01T00:00:00.000Z";
    const contentHash = "a".repeat(64);
    await client.execute({
      sql: `INSERT INTO cheatsheet_documents (
        id, discipline_id, section_id, slug, title, markdown_path, content_hash,
        file_size, version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "markdown-1",
        "discipline-1",
        "section-1",
        "host-baseline",
        "Host baseline",
        "content/cheatsheets/linux/host-baseline.md",
        contentHash,
        512,
        "1.0.0",
        now,
        now,
      ],
    });
    await assert.rejects(
      client.execute({
        sql: `UPDATE cheatsheet_documents SET
          status = 'uploaded', uploaded_at = ? WHERE id = ?`,
        args: [now, "markdown-1"],
      }),
    );

    await client.execute({
      sql: `UPDATE cheatsheet_documents SET
        cloudinary_public_id = ?, cloudinary_url = ?, status = 'uploaded',
        uploaded_at = ? WHERE id = ?`,
      args: [
        "cybersecurityhub/cheatsheets/linux/host-baseline/v1.0.0.md",
        "https://res.cloudinary.com/test/raw/upload/v1/host-baseline.md",
        now,
        "markdown-1",
      ],
    });
    await client.execute({
      sql: `INSERT INTO cheatsheet_document_versions (
        id, document_id, version, content_hash, cloudinary_public_id,
        cloudinary_url, file_size, uploaded_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "markdown-version-1",
        "markdown-1",
        "1.0.0",
        contentHash,
        "cybersecurityhub/cheatsheets/linux/host-baseline/v1.0.0.md",
        "https://res.cloudinary.com/test/raw/upload/v1/host-baseline.md",
        512,
        now,
        now,
      ],
    });
    await assert.rejects(
      client.execute("DELETE FROM cheatsheet_sections WHERE id = ?", ["section-1"]),
    );
  } finally {
    await client.close();
  }
});
