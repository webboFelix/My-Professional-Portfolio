import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";
import { exportCheatsheetMarkdown } from "./exportCheatsheetsToMarkdown.js";

test("Markdown export creates source files and preserves existing edits", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "cheatsheet-export-"));
  const expectedDocuments = initialCheatsheetSeed.reduce(
    (count, discipline) => count + discipline.sections.length + 1,
    0,
  );
  try {
    const first = await exportCheatsheetMarkdown(
      initialCheatsheetSeed,
      directory,
      "2026-12-29",
    );
    assert.deepEqual(first, {
      discovered: expectedDocuments,
      created: expectedDocuments,
      preserved: 0,
    });

    const sectionPath = path.join(
      directory,
      "cloud-computing",
      "aws-cli-identity.md",
    );
    const contents = await readFile(sectionPath, "utf8");
    assert.match(contents, /^---\ntitle: "AWS CLI profiles and identity"/);
    assert.match(contents, /status: published/);
    assert.match(contents, /aws sts get-caller-identity/);

    await writeFile(sectionPath, "locally maintained content\n", "utf8");
    const second = await exportCheatsheetMarkdown(
      initialCheatsheetSeed,
      directory,
      "2026-12-29",
    );
    assert.deepEqual(second, {
      discovered: expectedDocuments,
      created: 0,
      preserved: expectedDocuments,
    });
    assert.equal(await readFile(sectionPath, "utf8"), "locally maintained content\n");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("Markdown export rejects unsafe discipline and subsection paths", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "cheatsheet-export-"));
  try {
    await assert.rejects(
      exportCheatsheetMarkdown(
        [{ ...initialCheatsheetSeed[0], slug: "../outside" }],
        directory,
        "2026-12-29",
      ),
      /discipline slug must be a lowercase slug/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
