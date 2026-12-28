import assert from "node:assert/strict";
import { test } from "node:test";

process.env.TURSO_DATABASE_URL = ":memory:";
process.env.TURSO_AUTH_TOKEN = "";
process.env.CERTIFICATE_ADMIN_TOKEN = "test-certificate-admin-token-32-characters";

const [{ default: app }, database, { runMigrations }, { createCertificate }] =
  await Promise.all([
    import("./app.js"),
    import("./db/client.js"),
    import("./db/migrate.js"),
    import("./db/certificateRepository.js"),
  ]);

test("certificate admin routes require the token and keep drafts out of public reads", async () => {
  const client = database.getDatabaseClient();
  await runMigrations(client);
  await createCertificate(
    {
      id: "certificate-admin-draft",
      title: "Draft credential",
      issuer: "Test Issuer",
      description: null,
      credentialId: null,
      credentialUrl: null,
      certificateFileUrl: "https://res.cloudinary.com/test/certificate.pdf",
      certificateFileKey: "raw:test-certificate",
      thumbnailUrl: null,
      issueDate: "2026-03-01",
      expiryDate: null,
      doesNotExpire: true,
      skills: [],
      category: null,
      status: "draft",
      verificationStatus: "not_provided",
      isFeatured: false,
      displayOrder: 0,
    },
    client,
  );

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const unauthorized = await fetch(`${baseUrl}/api/certificates/admin`);
    assert.equal(unauthorized.status, 401);

    const adminResponse = await fetch(`${baseUrl}/api/certificates/admin`, {
      headers: {
        "X-Certificate-Admin-Token": process.env.CERTIFICATE_ADMIN_TOKEN,
      },
    });
    assert.equal(adminResponse.status, 200);
    const adminPage = await adminResponse.json();
    assert.equal(adminPage.total, 1);
    assert.equal(adminPage.items[0].status, "draft");

    const publicResponse = await fetch(`${baseUrl}/api/certificates`);
    assert.equal(publicResponse.status, 200);
    const publicPage = await publicResponse.json();
    assert.equal(publicPage.total, 0);
    assert.deepEqual(publicPage.items, []);

    const form = new FormData();
    form.append(
      "metadata",
      JSON.stringify({
        title: "Invalid upload",
        issuer: "Test Issuer",
        issueDate: "2026-03-01",
        doesNotExpire: true,
        skills: [],
        status: "draft",
      }),
    );
    form.append(
      "file",
      new Blob(["not a PDF"], { type: "application/pdf" }),
      "certificate.pdf",
    );
    const invalidUpload = await fetch(`${baseUrl}/api/certificates/admin`, {
      method: "POST",
      headers: {
        "X-Certificate-Admin-Token": process.env.CERTIFICATE_ADMIN_TOKEN,
      },
      body: form,
    });
    assert.equal(invalidUpload.status, 400);

    const publishResponse = await fetch(
      `${baseUrl}/api/certificates/admin/certificate-admin-draft/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Certificate-Admin-Token": process.env.CERTIFICATE_ADMIN_TOKEN,
        },
        body: JSON.stringify({ status: "published" }),
      },
    );
    assert.equal(publishResponse.status, 200);
    const publishedPage = await fetch(`${baseUrl}/api/certificates`);
    assert.equal((await publishedPage.json()).total, 1);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await database.closeDatabaseClient();
  }
});
