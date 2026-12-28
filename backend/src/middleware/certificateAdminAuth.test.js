import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidCertificateAdminToken } from "./certificateAdminAuth.js";

const token = "a".repeat(32);

test("certificate admin token check requires exact high-entropy configured value", () => {
  assert.equal(isValidCertificateAdminToken(token, token), true);
  assert.equal(isValidCertificateAdminToken(`${token}x`, token), false);
  assert.equal(isValidCertificateAdminToken(token, "short"), false);
  assert.equal(isValidCertificateAdminToken(undefined, token), false);
});
