import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { runMigrations } from "./migrate.js";
import {
  createDiscipline,
  createSection,
  deleteSection,
  updateDiscipline,
} from "./cheatsheetRepository.js";

test("sections can be deleted regardless of publication status", async (t) => {
  const client = createClient({ url: ":memory:" });
  t.after(() => client.close());
  await runMigrations(client);

  for (const published of [true, false]) {
    const discipline = await createDiscipline(
      {
        slug: published ? "published-delete" : "draft-delete",
        title: published ? "Published delete" : "Draft delete",
        description: "A test discipline.",
        overview: "A test overview.",
      },
      client,
    );
    const section = await createSection(
      {
        disciplineId: discipline.id,
        slug: "deletable-section",
        title: "Deletable section",
        summary: "A test section.",
        kind: "topic",
        content: "A sufficiently long test section for publication state coverage.".repeat(2),
        published,
      },
      client,
    );

    if (published) {
      await updateDiscipline(discipline.id, { published: true }, client);
    }

    const now = new Date().toISOString();
    const documentId = `document-${published ? "published" : "draft"}`;
    await client.execute({
      sql: `INSERT INTO cheatsheet_documents (
        id, discipline_id, section_id, slug, title, markdown_path,
        content_hash, version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        documentId,
        discipline.id,
        section.id,
        section.slug,
        section.title,
        `${discipline.slug}/${section.slug}.md`,
        "a".repeat(64),
        "1.0.0",
        now,
        now,
      ],
    });
    await client.execute({
      sql: `INSERT INTO cheatsheet_document_versions (
        id, document_id, version, content_hash, cloudinary_public_id,
        cloudinary_url, file_size, uploaded_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        `version-${published ? "published" : "draft"}`,
        documentId,
        "1.0.0",
        "b".repeat(64),
        `test/${documentId}`,
        `https://res.cloudinary.com/test/raw/upload/${documentId}.md`,
        0,
        now,
        now,
      ],
    });

    assert.equal(await deleteSection(section.id, client), true);
    assert.equal(await deleteSection(section.id, client), false);
    const remaining = await client.execute(
      "SELECT COUNT(*) AS count FROM cheatsheet_sections WHERE id = ?",
      [section.id],
    );
    assert.equal(Number(remaining.rows[0].count), 0);
    const detachedDocument = await client.execute(
      "SELECT section_id FROM cheatsheet_documents WHERE id = ?",
      [documentId],
    );
    assert.equal(detachedDocument.rows[0].section_id, null);
    const retainedVersion = await client.execute(
      "SELECT COUNT(*) AS count FROM cheatsheet_document_versions WHERE document_id = ?",
      [documentId],
    );
    assert.equal(Number(retainedVersion.rows[0].count), 1);
  }
});
