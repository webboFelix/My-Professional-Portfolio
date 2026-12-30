import assert from "node:assert/strict";
import { test } from "node:test";
import { slugifyMarkdownFilename } from "./markdownFilename.mjs";

test("local Markdown filenames become lowercase URL-safe slugs", () => {
  assert.equal(
    slugifyMarkdownFilename("Nmap – Network Scanning & Enumeration.MD"),
    "nmap-network-scanning-enumeration",
  );
  assert.equal(slugifyMarkdownFilename("  Café__Guide.md"), "cafe-guide");
  assert.equal(slugifyMarkdownFilename("already-valid.md"), "already-valid");
});

test("filenames with no URL-safe characters produce no slug", () => {
  assert.equal(slugifyMarkdownFilename("東京.md"), "");
});
