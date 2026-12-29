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
  { replaceAdministratorPassword },
  { hashPassword },
  { hashSessionToken, createSessionToken },
] = await Promise.all([
  import("./app.js"),
  import("./db/client.js"),
  import("./db/migrate.js"),
  import("./db/userRepository.js"),
  import("./db/userRepository.js"),
  import("./auth/password.js"),
  import("./auth/crypto.js"),
]);

test("administrator auth gates management APIs and preserves public read routes", async () => {
  const client = database.getDatabaseClient();
  await runMigrations(client);
  const adminId = randomUUID();
  const password = "correct horse battery staple";
  const passwordHash = await hashPassword(password);
  assert.equal(
    await createInitialAdministrator(
      {
        id: adminId,
        email: "Owner@Example.com",
        fullName: "Portfolio Owner",
        passwordHash,
      },
      client,
    ),
    true,
  );
  assert.equal(
    await createInitialAdministrator(
      {
        id: randomUUID(),
        email: "second@example.com",
        fullName: "Second Owner",
        passwordHash,
      },
      client,
    ),
    false,
  );
  await assert.rejects(
    client.execute({
      sql: `INSERT INTO users (
          id, email, full_name, password_hash, role, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'administrator', 1, ?, ?)`,
      args: [
        randomUUID(),
        "second-admin@example.com",
        "Second Admin",
        passwordHash,
        new Date().toISOString(),
        new Date().toISOString(),
      ],
    }),
  );

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const administrativeRequests = [
      ["/api/posts?all=true", "GET"],
      ["/api/posts/id/missing", "GET"],
      ["/api/posts", "POST"],
      ["/api/posts/missing", "PUT"],
      ["/api/posts/missing", "DELETE"],
      ["/api/labs?all=true", "GET"],
      ["/api/labs/id/missing", "GET"],
      ["/api/labs", "POST"],
      ["/api/labs/missing", "PUT"],
      ["/api/labs/missing", "DELETE"],
      ["/api/projects", "POST"],
      ["/api/projects/missing", "PUT"],
      ["/api/projects/missing", "DELETE"],
      ["/api/videos?all=true", "GET"],
      ["/api/videos/id/missing", "GET"],
      ["/api/videos", "POST"],
      ["/api/videos/missing", "PUT"],
      ["/api/videos/missing", "DELETE"],
      ["/api/contacts", "GET"],
      ["/api/contacts/missing/read", "PUT"],
      ["/api/contacts/missing", "DELETE"],
      ["/api/upload/image", "POST"],
      ["/api/upload/video", "POST"],
      ["/api/upload/markdown", "POST"],
      ["/api/upload/writeup", "POST"],
      ["/api/upload/documents", "GET"],
      ["/api/upload/documents", "POST"],
      ["/api/upload/documents/missing/preview", "GET"],
      ["/api/upload/documents/missing", "PUT"],
      ["/api/upload/documents/missing", "DELETE"],
      ["/api/certificates/admin", "GET"],
      ["/api/certificates/admin", "POST"],
      ["/api/certificates/admin/missing/status", "PATCH"],
    ];
    const unauthenticatedAdminResponses = await Promise.all(
      administrativeRequests.map(([path, method]) =>
        fetch(`${baseUrl}${path}`, { method }),
      ),
    );
    assert.deepEqual(
      unauthenticatedAdminResponses.map((response) => response.status),
      administrativeRequests.map(() => 401),
    );

    const publicRegistration = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "intruder@example.com", password }),
    });
    assert.equal(publicRegistration.status, 404);
    const userCount = await client.execute("SELECT COUNT(*) AS count FROM users");
    assert.equal(Number(userCount.rows[0].count), 1);

    const publicProjects = await fetch(`${baseUrl}/api/portfolio/projects`);
    assert.equal(publicProjects.status, 200);
    for (const publicPath of [
      "/api/posts",
      "/api/labs",
      "/api/projects",
      "/api/videos",
      "/api/stats",
    ]) {
      assert.equal((await fetch(`${baseUrl}${publicPath}`)).status, 200);
    }
    const publicCertificates = await fetch(`${baseUrl}/api/certificates`);
    assert.equal(publicCertificates.status, 200);

    const badPassword = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "wrong password" }),
    });
    const unknownEmail = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "nobody@example.com", password }),
    });
    assert.equal(badPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(await badPassword.json(), await unknownEmail.json());

    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: " OWNER@example.com ", password }),
    });
    assert.equal(login.status, 200);
    const loginData = await login.json();
    assert.equal(loginData.user.email, "owner@example.com");
    assert.equal(loginData.user.fullName, "Portfolio Owner");
    assert.match(loginData.sessionToken, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(login.headers.get("cache-control"), "no-store");
    const storedAdministrator = await client.execute({
      sql: "SELECT email, password_hash, last_login_at FROM users WHERE id = ?",
      args: [adminId],
    });
    assert.equal(storedAdministrator.rows[0].email, "owner@example.com");
    assert.match(storedAdministrator.rows[0].password_hash, /^\$argon2id\$/);
    assert.notEqual(storedAdministrator.rows[0].password_hash, password);
    assert.ok(storedAdministrator.rows[0].last_login_at);
    const token = loginData.sessionToken;
    const bearer = { Authorization: `Bearer ${token}` };

    const me = await fetch(`${baseUrl}/api/auth/me`, { headers: bearer });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).role, "administrator");

    const invalidSession = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${createSessionToken()}` },
    });
    assert.equal(invalidSession.status, 401);

    const editorId = randomUUID();
    const editorToken = createSessionToken();
    const now = new Date().toISOString();
    await client.execute({
      sql: `INSERT INTO users (
          id, email, full_name, password_hash, role, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'editor', 1, ?, ?)`,
      args: [editorId, "editor@example.com", "Editor", passwordHash, now, now],
    });
    await client.execute({
      sql: `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, created_at
        ) VALUES (?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        editorId,
        hashSessionToken(editorToken),
        new Date(Date.now() + 60_000).toISOString(),
        now,
      ],
    });
    const wrongRole = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(wrongRole.status, 403);

    const expiredToken = createSessionToken();
    await client.execute({
      sql: `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, created_at
        ) VALUES (?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        adminId,
        hashSessionToken(expiredToken),
        "2000-01-01T00:00:00.000Z",
        "1999-01-01T00:00:00.000Z",
      ],
    });
    const expiredSession = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredSession.status, 401);

    const invalidExpiryToken = createSessionToken();
    await client.execute({
      sql: `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, created_at
        ) VALUES (?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        adminId,
        hashSessionToken(invalidExpiryToken),
        "invalid-expiry",
        now,
      ],
    });
    const invalidExpirySession = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${invalidExpiryToken}` },
    });
    assert.equal(invalidExpirySession.status, 401);

    const revokedToken = createSessionToken();
    await client.execute({
      sql: `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, created_at, revoked_at
        ) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        adminId,
        hashSessionToken(revokedToken),
        new Date(Date.now() + 60_000).toISOString(),
        now,
        now,
      ],
    });
    const revokedSession = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${revokedToken}` },
    });
    assert.equal(revokedSession.status, 401);

    const unauthenticatedCrud = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Denied", date: "2026-01-01" }),
    });
    assert.equal(unauthenticatedCrud.status, 401);

    const createProject = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { ...bearer, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Protected project", date: "2026-01-01" }),
    });
    assert.equal(createProject.status, 201);

    const otherToken = createSessionToken();
    await client.execute({
      sql: `INSERT INTO sessions (
          id, user_id, token_hash, expires_at, created_at
        ) VALUES (?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        adminId,
        hashSessionToken(otherToken),
        new Date(Date.now() + 60_000).toISOString(),
        now,
      ],
    });

    const incorrectPasswordChange = await fetch(`${baseUrl}/api/auth/password`, {
      method: "PUT",
      headers: { ...bearer, "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: "wrong current password",
        newPassword: "a different correct password",
      }),
    });
    assert.equal(incorrectPasswordChange.status, 400);

    const passwordChange = await fetch(`${baseUrl}/api/auth/password`, {
      method: "PUT",
      headers: { ...bearer, "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: password,
        newPassword: "a different correct password",
      }),
    });
    assert.equal(passwordChange.status, 204);
    assert.equal(
      (
        await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${otherToken}` },
        })
      ).status,
      401,
    );
    const oldPasswordLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password }),
    });
    assert.equal(oldPasswordLogin.status, 401);
    const changedPasswordLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "owner@example.com",
        password: "a different correct password",
      }),
    });
    assert.equal(changedPasswordLogin.status, 200);
    assert.equal(
      (await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${(await changedPasswordLogin.json()).sessionToken}`,
        },
      })).status,
      200,
    );

    await replaceAdministratorPassword(
      {
        userId: adminId,
        passwordHash: await hashPassword("emergency recovery password"),
      },
      client,
    );
    assert.equal(
      (await fetch(`${baseUrl}/api/auth/me`, { headers: bearer })).status,
      401,
    );
    const recoveryLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "owner@example.com",
        password: "emergency recovery password",
      }),
    });
    assert.equal(recoveryLogin.status, 200);
    const recoveryToken = (await recoveryLogin.json()).sessionToken;

    const loginAttemptStatuses = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "nobody@example.com",
          password: "incorrect password",
        }),
      });
      loginAttemptStatuses.push(response.status);
    }
    assert.deepEqual(loginAttemptStatuses, [401, 401, 401, 401, 429]);

    await client.execute("UPDATE users SET is_active = 0 WHERE id = ?", [adminId]);
    const disabledAccount = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${recoveryToken}` },
    });
    assert.equal(disabledAccount.status, 401);
    await client.execute("UPDATE users SET is_active = 1 WHERE id = ?", [adminId]);

    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${recoveryToken}` },
    });
    assert.equal(logout.status, 204);
    assert.equal(
      (
        await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${recoveryToken}` },
        })
      ).status,
      401,
    );

    const auditTypes = await client.execute(
      "SELECT DISTINCT event_type FROM auth_audit_events",
    );
    const recordedEvents = new Set(auditTypes.rows.map((row) => row.event_type));
    for (const eventType of [
      "administrator_created",
      "failed_login",
      "successful_login",
      "password_change",
      "administrator_password_reset",
      "session_revoked",
      "logout",
      "admin_action",
    ]) {
      assert.equal(recordedEvents.has(eventType), true, `${eventType} was audited`);
    }
    const storedTokens = await client.execute(
      "SELECT token_hash FROM sessions WHERE user_id = ?",
      [adminId],
    );
    assert.equal(
      storedTokens.rows.some((row) => row.token_hash === token),
      false,
    );
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await database.closeDatabaseClient();
  }
});
