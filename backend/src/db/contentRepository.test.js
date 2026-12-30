import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import {
  createRecord,
  deleteRecord,
  getPublicRecordById,
  getRecordBySlug,
  listPublicCategories,
  listRecordPage,
  listRecords,
  updateRecord,
} from "./contentRepository.js";
import { runMigrations } from "./migrate.js";

test("content repository preserves ordered array fields and published filtering", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    await runMigrations(client);
    const draft = await createRecord(
      "posts",
      {
        title: "Draft",
        slug: ["draft-slug", "legacy-slug"],
        date: "2026-01-01T00:00:00.000Z",
        excerpt: "Example post",
        tags: ["security", "sqlite", " Security ", "SQLITE"],
      },
      { id: "post-1", client },
    );

    assert.equal(draft.slug, "draft-slug");
    assert.deepEqual(draft.slugAliases, ["legacy-slug"]);
    assert.deepEqual(draft.tags, ["security", "sqlite"]);
    assert.equal(draft.published, false);
    assert.equal(await getRecordBySlug("posts", "legacy-slug", {}, client), null);

    await updateRecord(
      "posts",
      "post-1",
      { published: true, tags: ["turso"] },
      client,
    );
    assert.equal(
      (await getRecordBySlug("posts", "legacy-slug", {}, client)).$id,
      "post-1",
    );
    assert.deepEqual(
      (await listRecords("posts", {}, client)).map((record) => record.$id),
      ["post-1"],
    );
    assert.equal((await deleteRecord("posts", "post-1", client)), true);
    assert.equal((await deleteRecord("posts", "post-1", client)), false);
  } finally {
    await client.close();
  }
});

test("video records preserve fractional durations", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    await runMigrations(client);
    const record = await createRecord(
      "videos",
      {
        title: "Video",
        slug: "video",
        description: "Test video",
        cloudinaryUrl: "https://res.cloudinary.com/example/video/upload/video.mp4",
        cloudinaryPublicId: "video",
        duration: 12.75,
        date: "2026-01-01T00:00:00.000Z",
      },
      { id: "video-1", client },
    );

    assert.equal(record.duration, 12.75);
    await updateRecord("videos", "video-1", { duration: 18.5 }, client);
    assert.equal((await listRecords("videos", { includeDrafts: true }, client))[0].duration, 18.5);
  } finally {
    await client.close();
  }
});

test("public portfolio pages filter drafts, categories, and literal search characters", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    await runMigrations(client);
    await createRecord(
      "labs",
      {
        title: "Network 100% Lab",
        slug: "network-lab",
        date: "2026-03-01T00:00:00.000Z",
        difficulty: "Intermediate",
        platform: "Networking",
        tags: ["firewall"],
        published: true,
      },
      { id: "lab-public", client },
    );
    await createRecord(
      "labs",
      {
        title: "Private network lab",
        slug: "private-network-lab",
        date: "2026-03-02T00:00:00.000Z",
        difficulty: "Beginner",
        platform: "Networking",
        tags: ["draft"],
      },
      { id: "lab-draft", client },
    );

    const page = await listRecordPage(
      "labs",
      { page: 1, limit: 10, category: "networking", search: "100%" },
      client,
    );
    assert.equal(page.total, 1);
    assert.equal(page.items[0].$id, "lab-public");
    assert.equal(Object.hasOwn(page.items[0], "$permissions"), false);
    assert.equal(await getPublicRecordById("labs", "lab-draft", client), null);
    assert.equal(
      (await getPublicRecordById("labs", "lab-public", client)).$id,
      "lab-public",
    );
    assert.equal(
      Object.hasOwn(await getPublicRecordById("labs", "lab-public", client), "$permissions"),
      false,
    );
    assert.deepEqual(await listPublicCategories("labs", client), [
      "firewall",
      "Intermediate",
      "Networking",
    ]);
    await assert.rejects(
      listRecordPage("projects", { category: "security" }, client),
      /Category filtering is not available/,
    );
  } finally {
    await client.close();
  }
});
