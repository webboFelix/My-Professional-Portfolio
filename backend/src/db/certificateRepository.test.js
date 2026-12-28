import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import {
  createCertificate,
  countPublishedCertificates,
  getPublishedCertificateById,
  listPublishedCertificateFacets,
  listAdminCertificates,
  listPublishedCertificates,
  updateCertificateStatus,
} from "./certificateRepository.js";
import { runMigrations } from "./migrate.js";

test("certificate queries return only published public fields", async () => {
  const client = createClient({ url: ":memory:" });
  const now = "2026-04-01T00:00:00.000Z";

  try {
    await runMigrations(client);
    for (const [id, status, title] of [
      ["cert-public", "published", "Cloud Security"],
      ["cert-draft", "draft", "Private certificate"],
    ]) {
      await client.execute({
        sql: `INSERT INTO certificates (
          id, title, issuer, issue_date, skills_json, status,
          category, certificate_file_url, certificate_file_key, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          title,
          "Example Issuer",
          "2026-01-15",
          '["Cloud Security"]',
          status,
          status === "published" ? "Cloud" : "Private",
          "https://res.cloudinary.com/example/certificate.pdf",
          "internal-storage-key",
          now,
          now,
        ],
      });

    }

    const page = await listPublishedCertificates(
      { page: 1, limit: 10, issuer: "example issuer" },
      client,
    );
    assert.equal(page.total, 1);
    assert.equal(page.items[0].id, "cert-public");
    assert.deepEqual(page.items[0].skills, ["Cloud Security"]);
    assert.equal(Object.hasOwn(page.items[0], "certificateFileKey"), false);
    assert.equal(await countPublishedCertificates(client), 1);
    assert.deepEqual(await listPublishedCertificateFacets(client), {
      categories: ["Cloud"],
      issuers: ["Example Issuer"],
    });
    assert.equal(await getPublishedCertificateById("cert-draft", client), null);
    assert.equal(
      (await getPublishedCertificateById("cert-public", client)).title,
      "Cloud Security",
    );
  } finally {
    await client.close();
  }
});

test("certificate admin repository creates drafts and updates publication status", async () => {
  const client = createClient({ url: ":memory:" });

  try {
    await runMigrations(client);
    const saved = await createCertificate(
      {
        id: "cert-managed",
        title: "Secure Cloud",
        issuer: "Example Academy",
        description: null,
        credentialId: null,
        credentialUrl: null,
        certificateFileUrl: "https://res.cloudinary.com/example/certificate.pdf",
        certificateFileKey: "raw:certificate-managed",
        thumbnailUrl: null,
        issueDate: "2026-03-01",
        expiryDate: null,
        doesNotExpire: true,
        skills: ["Cloud Security"],
        category: "Cloud",
        status: "draft",
        verificationStatus: "not_provided",
        isFeatured: false,
        displayOrder: 0,
      },
      client,
    );

    assert.equal(saved.status, "draft");
    assert.equal(saved.title, "Secure Cloud");
    assert.equal(Object.hasOwn(saved, "certificateFileKey"), false);
    assert.equal((await listAdminCertificates({}, client)).total, 1);
    assert.equal(
      (await updateCertificateStatus("cert-managed", "published", client)).status,
      "published",
    );
    assert.equal(await countPublishedCertificates(client), 1);
  } finally {
    await client.close();
  }
});
