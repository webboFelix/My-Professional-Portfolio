import assert from "node:assert/strict";
import { test } from "node:test";
import { getSecret } from "./secrets.js";

test("getSecret accepts documented uppercase environment variable names", () => {
  const name = "CLOUDINARY_CLOUD_NAME";
  const previous = process.env[name];
  const previousLower = process.env[name.toLowerCase()];
  delete process.env[name.toLowerCase()];
  process.env[name] = "test-cloud";

  try {
    assert.equal(getSecret(name.toLowerCase()), "test-cloud");
  } finally {
    if (previous === undefined) delete process.env[name];
    else process.env[name] = previous;
    if (previousLower === undefined) delete process.env[name.toLowerCase()];
    else process.env[name.toLowerCase()] = previousLower;
  }
});
