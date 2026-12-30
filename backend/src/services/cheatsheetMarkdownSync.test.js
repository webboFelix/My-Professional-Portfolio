import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";
import { runMigrations } from "../db/migrate.js";
import { seedCheatsheetContent } from "../scripts/seedCheatsheets.js";
import {
  parseMarkdownDocument,
  syncCheatsheetMarkdown,
  syncUploadedCheatsheetMarkdown,
} from "./cheatsheetMarkdownSync.js";

function markdown(
  body = "## Overview\n\nRead-only reference content.",
  { slug = "host-inventory", title = "Host inventory" } = {},
) {
  return `---
title: "${title}"
slug: "${slug}"
discipline: "linux"
category: "command"
description: "A read-only Linux host baseline."
difficulty: "Beginner"
platforms:
  - "linux"
tags:
  - "inventory"
  - "read-only"
version: "1.0.0"
status: "published"
updated_at: "2026-03-19"
---
${body}
`;
}

test("Markdown parser requires path-matched metadata and extracts the body", () => {
  const parsed = parseMarkdownDocument(markdown(), "linux/host-inventory.md");
  assert.equal(parsed.metadata.discipline, "linux");
  assert.equal(parsed.metadata.slug, "host-inventory");
  assert.equal(parsed.body, "## Overview\n\nRead-only reference content.");
  assert.equal(parsed.hash.length, 64);

  assert.throws(
    () => parseMarkdownDocument(markdown(), "windows/host-inventory.md"),
    /match the Markdown path/,
  );
  assert.throws(
    () => parseMarkdownDocument(markdown().replace('status: "published"', 'status: "online"'), "linux/host-inventory.md"),
    /status must be published or draft/,
  );
});

test("single-file Markdown uploads preview first, preserve metadata, and require update permission", async (t) => {
  const client = createClient({ url: ":memory:" });
  t.after(() => client.close());
  await runMigrations(client);
  await seedCheatsheetContent(initialCheatsheetSeed, client);

  const content = Buffer.from(
    "## Overview\n\nReview a Linux host using an approved account and compare the results with the approved inventory baseline.\n\n~~~bash\nid\n~~~\n",
    "utf8",
  );
  const options = {
    client,
    content,
    fileName: "manual-linux-baseline.md",
    metadata: {
      discipline: "linux",
      subdiscipline: "Ubuntu",
      title: "Manual Linux baseline",
      description: "A reviewed read-only Linux host baseline.",
      category: "command",
      difficulty: "Beginner",
      tags: ["linux", "inventory"],
      published: true,
    },
    cloudName: "test-cloud",
    verifyAsset: async () => {},
  };

  const preview = await syncUploadedCheatsheetMarkdown(options);
  assert.equal(preview.dryRun, true);
  assert.equal(preview.wouldCreate, 1, JSON.stringify(preview.results));
  assert.equal(preview.results[0].path, "linux/manual-linux-baseline.md");
  assert.equal(
    (await client.execute("SELECT COUNT(*) AS count FROM cheatsheet_documents")).rows[0].count,
    0,
  );

  let uploadedContent;
  const uploaded = await syncUploadedCheatsheetMarkdown({
    ...options,
    dryRun: false,
    uploadAsset: async (bytes, uploadOptions) => {
      uploadedContent = bytes;
      return {
        public_id: uploadOptions.publicId,
        secure_url: `https://res.cloudinary.com/test-cloud/raw/upload/${uploadOptions.publicId}.md`,
      };
    },
  });
  assert.equal(uploaded.uploaded, 1);
  assert.deepEqual(uploadedContent, content);

  let document = (await client.execute(
    "SELECT status, file_size, markdown_path, version FROM cheatsheet_documents WHERE slug = ?",
    ["manual-linux-baseline"],
  )).rows[0];
  assert.equal(document.status, "uploaded");
  assert.equal(Number(document.file_size), content.length);
  assert.equal(document.markdown_path, "content/cheatsheets/linux/manual-linux-baseline.md");
  assert.equal(document.version, "1.0.0");

  const revisedOptions = {
    ...options,
    content: Buffer.from(
      "## Updated\n\nUpdated, reviewed reference. Compare the output with the approved host baseline before publishing.\n",
      "utf8",
    ),
  };
  const blockedUpdate = await syncUploadedCheatsheetMarkdown(revisedOptions);
  assert.equal(blockedUpdate.failed, 1);
  assert.match(blockedUpdate.results[0].error, /Enable Update Existing/);

  const updated = await syncUploadedCheatsheetMarkdown({
    ...revisedOptions,
    dryRun: false,
    updateExisting: true,
    uploadAsset: async (_bytes, uploadOptions) => ({
      public_id: uploadOptions.publicId,
      secure_url: `https://res.cloudinary.com/test-cloud/raw/upload/${uploadOptions.publicId}.md`,
    }),
  });
  assert.equal(updated.uploaded, 1);
  assert.equal(updated.results[0].version, "1.0.1");

  const section = (await client.execute(
    "SELECT title, summary, platform, content_md, published FROM cheatsheet_sections WHERE slug = ? AND discipline_id = (SELECT id FROM cheatsheet_disciplines WHERE slug = 'linux')",
    ["manual-linux-baseline"],
  )).rows[0];
  assert.equal(section.title, "Manual Linux baseline");
  assert.equal(section.platform, "Ubuntu");
  assert.equal(
    section.content_md,
    "## Updated\n\nUpdated, reviewed reference. Compare the output with the approved host baseline before publishing.",
  );
  assert.equal(Number(section.published), 1);

  await assert.rejects(
    syncUploadedCheatsheetMarkdown({
      ...options,
      fileName: "../manual-linux-baseline.md",
    }),
    /single Markdown file/,
  );
});

test("Markdown sync is dry-run by default, retries safely, versions changes, and skips unchanged files", async (t) => {
  const client = createClient({ url: ":memory:" });
  const contentRoot = await mkdtemp(path.join(os.tmpdir(), "cheatsheet-sync-"));
  t.after(async () => {
    await client.close();
    await rm(contentRoot, { recursive: true, force: true });
  });
  await runMigrations(client);
  await seedCheatsheetContent(initialCheatsheetSeed, client);
  const linuxDirectory = path.join(contentRoot, "linux");
  await mkdir(linuxDirectory);
  const documentPath = path.join(linuxDirectory, "additional-baseline.md");
  const initialMarkdown = markdown(undefined, {
    slug: "additional-baseline",
    title: "Additional baseline",
  });
  await writeFile(documentPath, initialMarkdown, "utf8");

  const preview = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    cloudName: "test-cloud",
  });
  assert.equal(preview.dryRun, true);
  assert.equal(preview.wouldCreate, 1);
  assert.equal((await client.execute("SELECT COUNT(*) AS count FROM cheatsheet_documents")).rows[0].count, 0);

  let uploadAttempts = 0;
  const failedUpload = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    dryRun: false,
    cloudName: "test-cloud",
    uploadAsset: async (_content, options) => {
      uploadAttempts += 1;
      return {
        public_id: options.publicId,
        secure_url: `https://res.cloudinary.com/test-cloud/raw/upload/${options.publicId}.md`,
      };
    },
    verifyAsset: async () => {
      throw new Error("the uploaded asset is not accessible yet");
    },
  });
  assert.equal(failedUpload.failed, 1);
  assert.match(failedUpload.results[0].error, /Upload may exist/);
  let row = (await client.execute(
    "SELECT status, pending_version, pending_public_id FROM cheatsheet_documents",
  )).rows[0];
  assert.equal(row.status, "failed");
  assert.equal(row.pending_version, "1.0.0");

  const successfulUpload = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    dryRun: false,
    cloudName: "test-cloud",
    verifyAsset: async () => {},
    uploadAsset: async (_content, options) => {
      uploadAttempts += 1;
      return {
        public_id: options.publicId,
        secure_url: `https://res.cloudinary.com/test-cloud/raw/upload/${options.publicId}.md`,
      };
    },
  });
  assert.equal(successfulUpload.uploaded, 1);
  assert.equal(uploadAttempts, 2);
  row = (await client.execute(
    "SELECT status, version, cloudinary_url, content_hash FROM cheatsheet_documents",
  )).rows[0];
  assert.equal(row.status, "uploaded");
  assert.equal(row.version, "1.0.0");
  assert.match(row.cloudinary_url, /^https:\/\/res\.cloudinary\.com\/test-cloud\/raw\/upload\//);

  const unchanged = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    dryRun: false,
    cloudName: "test-cloud",
    uploadAsset: async () => {
      throw new Error("Unchanged content must not upload.");
    },
  });
  assert.equal(unchanged.unchanged, 1);

  const revisedMarkdown = markdown("## Overview\n\nUpdated reference content.", {
    slug: "additional-baseline",
    title: "Additional baseline",
  });
  await writeFile(documentPath, revisedMarkdown, "utf8");
  const preserved = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    dryRun: false,
    cloudName: "test-cloud",
    uploadAsset: async () => {
      throw new Error("Existing content must not upload without update permission.");
    },
  });
  assert.equal(preserved.preservedExisting, 1);
  assert.equal(preserved.results[0].status, "preserved-existing");
  const unchangedSection = await client.execute(
    "SELECT content_md FROM cheatsheet_sections WHERE slug = 'additional-baseline' AND discipline_id = (SELECT id FROM cheatsheet_disciplines WHERE slug = 'linux')",
  );
  assert.equal(unchangedSection.rows[0].content_md, "## Overview\n\nRead-only reference content.");

  const updated = await syncCheatsheetMarkdown({
    client,
    contentRoot,
    dryRun: false,
    allowExistingUpdates: true,
    cloudName: "test-cloud",
    verifyAsset: async () => {},
    uploadAsset: async (_content, options) => ({
      public_id: options.publicId,
      secure_url: `https://res.cloudinary.com/test-cloud/raw/upload/${options.publicId}.md`,
    }),
  });
  assert.equal(updated.uploaded, 1);
  assert.equal(updated.results[0].version, "1.0.1");
  const versions = await client.execute(
    "SELECT version FROM cheatsheet_document_versions ORDER BY version",
  );
  assert.deepEqual(versions.rows.map((version) => version.version), ["1.0.0", "1.0.1"]);
  const section = await client.execute(
    "SELECT content_md FROM cheatsheet_sections WHERE slug = 'additional-baseline' AND discipline_id = (SELECT id FROM cheatsheet_disciplines WHERE slug = 'linux')",
  );
  assert.equal(section.rows[0].content_md, "## Overview\n\nUpdated reference content.");
});

test("Markdown sync batches database lookups when previewing multiple files", async (t) => {
  const client = createClient({ url: ":memory:" });
  const contentRoot = await mkdtemp(path.join(os.tmpdir(), "cheatsheet-sync-batch-"));
  t.after(async () => {
    await client.close();
    await rm(contentRoot, { recursive: true, force: true });
  });
  await runMigrations(client);
  await seedCheatsheetContent(initialCheatsheetSeed, client);
  const linuxDirectory = path.join(contentRoot, "linux");
  await mkdir(linuxDirectory);
  await Promise.all(
    ["one", "two", "three"].map((slug) =>
      writeFile(
        path.join(linuxDirectory, `${slug}.md`),
        markdown(undefined, { slug, title: `Linux ${slug}` }),
        "utf8",
      ),
    ),
  );

  const queries = [];
  const trackingClient = {
    execute: async (query) => {
      queries.push(typeof query === "string" ? query : query.sql);
      return client.execute(query);
    },
  };
  const report = await syncCheatsheetMarkdown({
    client: trackingClient,
    contentRoot,
  });

  assert.equal(report.wouldCreate, 3);
  assert.equal(queries.length, 3);
});
