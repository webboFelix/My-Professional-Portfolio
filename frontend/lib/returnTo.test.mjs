import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeReturnTo } from "./returnTo.mjs";

test("return destinations preserve internal content paths and queries", () => {
  assert.equal(
    sanitizeReturnTo("/cheatsheets/cloud-computing?section=section-1#overview"),
    "/cheatsheets/cloud-computing?section=section-1#overview",
  );
});

test("return destinations reject external redirects and gate loops", () => {
  for (const value of [
    "https://attacker.example",
    "//attacker.example/path",
    "/%2f%2fattacker.example",
    "/%5c%5cattacker.example",
    "/gate",
    "/gate?returnTo=%2Fposts%2Fexample",
    "/gate/subpath",
    "/posts/\r\nLocation:https://attacker.example",
    `/${"a".repeat(2048)}`,
  ]) {
    assert.equal(sanitizeReturnTo(value), null, value);
  }
});
