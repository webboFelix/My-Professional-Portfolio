import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

process.env.TURSO_DATABASE_URL = ":memory:";
process.env.TURSO_AUTH_TOKEN = "";
process.env.RESEND_API_KEY = "re_test";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";

const [
  { default: app },
  database,
  { runMigrations },
  { createInitialAdministrator },
  { hashPassword },
] = await Promise.all([
  import("./app.js"),
  import("./db/client.js"),
  import("./db/migrate.js"),
  import("./db/userRepository.js"),
  import("./auth/password.js"),
]);

test("cheatsheet content is public only when published and all management requires an administrator", async () => {
  const client = database.getDatabaseClient();
  await runMigrations(client);
  const adminPassword = "correct horse battery staple";
  await createInitialAdministrator(
    {
      id: randomUUID(),
      email: "docs-owner@example.com",
      fullName: "Documentation Owner",
      passwordHash: await hashPassword(adminPassword),
    },
    client,
  );

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}/api/cheatsheets`;
  const jsonRequest = (url, method, body, token) =>
    fetch(`${baseUrl}${url}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  try {
    const administrativeRequests = [
      ["/admin", "GET"],
      ["?all=true", "GET"],
      ["/admin/linux", "GET"],
      ["/admin/disciplines", "POST"],
      ["/admin/disciplines/missing", "PUT"],
      ["/admin/disciplines/missing", "DELETE"],
      ["/admin/sections", "POST"],
      ["/admin/sections/missing", "PUT"],
      ["/admin/sections/missing", "DELETE"],
      ["/admin/sections/reorder", "PUT"],
      ["/admin/upload", "POST"],
    ];
    const unauthenticatedResponses = await Promise.all(
      administrativeRequests.map(([path, method]) => jsonRequest(path, method)),
    );
    assert.deepEqual(
      unauthenticatedResponses.map((response) => response.status),
      administrativeRequests.map(() => 401),
    );
    assert.deepEqual(await (await jsonRequest("", "GET")).json(), []);
    assert.deepEqual(await (await jsonRequest("/search?q=linux", "GET")).json(), {
      results: [],
    });

    const login = await fetch(`http://127.0.0.1:${address.port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "docs-owner@example.com",
        password: adminPassword,
      }),
    });
    assert.equal(login.status, 200);
    const { sessionToken } = await login.json();

    const createdDisciplineResponse = await jsonRequest(
      "/admin/disciplines",
      "POST",
      {
        slug: "linux",
        title: "Linux Security",
        description: "Linux host administration and security.",
        overview: "A reviewed overview of Linux host security.",
        objectives: ["Review host security"],
        prerequisites: ["Authorized Linux host"],
        technologies: ["Linux"],
        resources: [],
        tags: ["Linux", "security", "SECURITY"],
        icon: "linux",
        sortOrder: 0,
        published: false,
      },
      sessionToken,
    );
    assert.equal(createdDisciplineResponse.status, 201);
    const createdDiscipline = await createdDisciplineResponse.json();
    assert.equal(createdDiscipline.icon, "linux");
    assert.deepEqual(JSON.parse(createdDiscipline.tags_json), ["linux", "security"]);

    const updatedDisciplineResponse = await jsonRequest(
      `/admin/disciplines/${createdDiscipline.id}`,
      "PUT",
      { icon: "kali-linux", tags: ["networking", "Networking", "Wireshark"] },
      sessionToken,
    );
    assert.equal(updatedDisciplineResponse.status, 200);
    const updatedDiscipline = await updatedDisciplineResponse.json();
    assert.equal(updatedDiscipline.icon, "kali-linux");
    const savedDiscipline = await (
      await jsonRequest("/admin/linux", "GET", undefined, sessionToken)
    ).json();
    assert.equal(savedDiscipline.icon, "kali-linux");
    assert.deepEqual(savedDiscipline.tags, ["networking", "wireshark"]);
    assert.equal(
      (
        await jsonRequest(
          `/admin/disciplines/${createdDiscipline.id}`,
          "PUT",
          { icon: "unsupported-brand" },
          sessionToken,
        )
      ).status,
      400,
    );

    const markdownUploadForm = (dryRun, confirmation) => {
      const form = new FormData();
      form.append("discipline", "linux");
      form.append("subdiscipline", "Linux");
      form.append("title", "Manual Linux guide");
      form.append("description", "A reviewed read-only Linux reference.");
      form.append("category", "command");
      form.append("difficulty", "Beginner");
      form.append("tags", JSON.stringify(["linux", "inventory"]));
      form.append("published", "false");
      form.append("updateExisting", "false");
      form.append("dryRun", String(dryRun));
      if (confirmation) form.append("confirmation", confirmation);
      form.append(
        "markdown",
        new Blob(["## Overview\n\n~~~bash\nid\n~~~\n"], { type: "text/markdown" }),
        "manual-linux-guide.md",
      );
      return form;
    };
    const missingUploadConfirmation = await fetch(`${baseUrl}/admin/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${sessionToken}` },
      body: markdownUploadForm(false),
    });
    assert.equal(missingUploadConfirmation.status, 400);

    const uploadPreview = await fetch(`${baseUrl}/admin/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${sessionToken}` },
      body: markdownUploadForm(true),
    });
    const uploadPreviewReport = await uploadPreview.json();
    assert.equal(uploadPreview.status, 200, JSON.stringify(uploadPreviewReport));
    assert.equal(uploadPreviewReport.wouldCreate, 1);
    assert.equal(
      (await client.execute("SELECT COUNT(*) AS count FROM cheatsheet_documents")).rows[0].count,
      0,
    );

    const createSection = async (slug, title, sortOrder, published = true) =>
      jsonRequest(
        "/admin/sections",
        "POST",
        {
          disciplineId: createdDiscipline.id,
          slug,
          title,
          summary: `${title} summary.`,
          kind: "command",
          content: `## Overview\n\n${title} is a documented, authorized host review.\n\n~~~bash\nid\nuname -r\n~~~\n\nVerify the output against the approved host baseline.`,
          platform: "Linux",
          difficulty: "Beginner",
          tags: ["linux", "inventory"],
          relatedSlugs: [],
          sortOrder,
          version: "1.0",
          published,
        },
        sessionToken,
      );

    const firstSectionResponse = await createSection(
      "host-inventory",
      "Host inventory",
      0,
    );
    const secondSectionResponse = await createSection(
      "service-review",
      "Service review",
      1,
      false,
    );
    assert.equal(firstSectionResponse.status, 201);
    assert.equal(secondSectionResponse.status, 201);
    const firstSection = await firstSectionResponse.json();
    const secondSection = await secondSectionResponse.json();
    const publishDiscipline = await jsonRequest(
      `/admin/disciplines/${createdDiscipline.id}`,
      "PUT",
      { published: true },
      sessionToken,
    );
    assert.equal(publishDiscipline.status, 200);

    const publicDisciplines = await (await jsonRequest("", "GET")).json();
    assert.equal(publicDisciplines.length, 1);
    assert.equal(publicDisciplines[0].icon, "kali-linux");
    assert.deepEqual(publicDisciplines[0].tags, ["networking", "wireshark"]);
    assert.equal(publicDisciplines[0].sectionCount, 1);
    assert.equal(publicDisciplines[0].commandCount, 1);

    const publicDetail = await (
      await jsonRequest("/linux", "GET")
    ).json();
    assert.equal(publicDetail.icon, "kali-linux");
    assert.deepEqual(publicDetail.tags, ["networking", "wireshark"]);
    assert.deepEqual(publicDetail.sections.map((section) => section.slug), [
      "host-inventory",
    ]);

    const search = await (
      await jsonRequest("/search?q=host%20inventry", "GET")
    ).json();
    assert.ok(search.results.some((result) => result.id === firstSection.id));

    const adminDetail = await (
      await jsonRequest("/admin/linux", "GET", undefined, sessionToken)
    ).json();
    assert.equal(adminDetail.sections.length, 2);
    const publishDraftSection = await jsonRequest(
      `/admin/sections/${secondSection.id}`,
      "PUT",
      { published: true },
      sessionToken,
    );
    assert.equal(publishDraftSection.status, 200);
    assert.equal(Boolean((await publishDraftSection.json()).published), true);

    const invalidReorder = await jsonRequest(
      "/admin/sections/reorder",
      "PUT",
      { disciplineId: createdDiscipline.id, orderedIds: [firstSection.id] },
      sessionToken,
    );
    assert.equal(invalidReorder.status, 400);
    const reordered = await jsonRequest(
      "/admin/sections/reorder",
      "PUT",
      {
        disciplineId: createdDiscipline.id,
        orderedIds: [secondSection.id, firstSection.id],
      },
      sessionToken,
    );
    assert.equal(reordered.status, 200);
    assert.deepEqual(
      (await reordered.json()).sections.map((section) => section.id),
      [secondSection.id, firstSection.id],
    );

    assert.equal(
      (
        await jsonRequest(
          `/admin/sections/${firstSection.id}`,
          "PUT",
          { title: "Changed without login" },
        )
      ).status,
      401,
    );
    assert.equal(
      (
        await jsonRequest(
          `/admin/sections/${firstSection.id}`,
          "DELETE",
          undefined,
        )
      ).status,
      401,
    );

    const blockedDisciplineDelete = await jsonRequest(
      `/admin/disciplines/${createdDiscipline.id}`,
      "DELETE",
      undefined,
      sessionToken,
    );
    assert.equal(blockedDisciplineDelete.status, 409);

    const duplicateSection = await createSection(
      "host-inventory",
      "Duplicate",
      3,
    );
    assert.equal(duplicateSection.status, 409);

    assert.equal(
      (
        await jsonRequest(
          `/admin/sections/${firstSection.id}`,
          "DELETE",
          undefined,
          sessionToken,
        )
      ).status,
      204,
    );
    assert.equal(
      (
        await jsonRequest(
          `/admin/sections/${secondSection.id}`,
          "DELETE",
          undefined,
          sessionToken,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await jsonRequest(
          `/admin/disciplines/${createdDiscipline.id}`,
          "PUT",
          { published: false },
          sessionToken,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await jsonRequest(
          `/admin/sections/${secondSection.id}`,
          "DELETE",
          undefined,
          sessionToken,
        )
      ).status,
      204,
    );
    assert.equal(
      (
        await jsonRequest(
          `/admin/disciplines/${createdDiscipline.id}`,
          "DELETE",
          undefined,
          sessionToken,
        )
      ).status,
      204,
    );
    assert.equal((await jsonRequest("/linux", "GET")).status, 404);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await database.closeDatabaseClient();
  }
});
