import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isSameOriginMutation,
  openBackendSession,
  sealBackendSession,
} from "./bffSession.mjs";

const secret = "local-test-secret-with-at-least-32-bytes";
const token = "a".repeat(43);
const expiresAt = "2026-12-29T20:00:00.000Z";

test("BFF cookie encrypts the backend token and expires with the backend session", () => {
  const value = sealBackendSession(token, expiresAt, secret);
  assert.equal(value.includes(token), false);
  assert.deepEqual(
    openBackendSession(value, secret, Date.parse("2026-12-29T15:00:00.000Z")),
    { token, expiresAt },
  );
  assert.equal(
    openBackendSession(value, secret, Date.parse("2026-12-29T20:00:00.000Z")),
    null,
  );
});

test("BFF cookie rejects tampering and a different encryption key", () => {
  const value = sealBackendSession(token, expiresAt, secret);
  const parts = value.split(".");
  parts[2] = `${parts[2][0] === "A" ? "B" : "A"}${parts[2].slice(1)}`;
  const tampered = parts.join(".");
  assert.equal(
    openBackendSession(tampered, secret, Date.parse("2026-12-29T15:00:00.000Z")),
    null,
  );
  assert.equal(
    openBackendSession(value, `${secret}-different`, Date.parse("2026-12-29T15:00:00.000Z")),
    null,
  );
});

test("cookie-authenticated mutations require exact same-origin requests", () => {
  const request = (origin, fetchSite = "same-origin") => ({
    url: "https://updater.example.com/api/auth/logout",
    headers: {
      get(name) {
        if (name === "origin") return origin;
        if (name === "sec-fetch-site") return fetchSite;
        return null;
      },
    },
  });

  assert.equal(isSameOriginMutation(request("https://updater.example.com")), true);
  assert.equal(isSameOriginMutation(request("https://attacker.example")), false);
  assert.equal(isSameOriginMutation(request(null)), false);
  assert.equal(
    isSameOriginMutation(request("https://updater.example.com", "cross-site")),
    false,
  );
});
