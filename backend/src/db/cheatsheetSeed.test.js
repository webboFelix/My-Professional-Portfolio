import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";
import { additionalCybersecurityDomains } from "../data/cheatsheetSecurityDomains.js";
import { runMigrations } from "./migrate.js";
import {
  countCodeBlocks,
  createDiscipline,
  getDisciplineBySlug,
  listDisciplines,
  updateDiscipline,
} from "./cheatsheetRepository.js";
import { seedCheatsheetContent } from "../scripts/seedCheatsheets.js";
import iconRegistry from "../../../shared/icons/icon-registry.json" with { type: "json" };

test("taxonomy defines 24 unique disciplines with actionable defensive references", () => {
  assert.equal(initialCheatsheetSeed.length, 24);
  assert.equal(
    new Set(initialCheatsheetSeed.map((discipline) => discipline.slug)).size,
    24,
  );
  for (const discipline of additionalCybersecurityDomains) {
    assert.ok(discipline.sections.length >= 2, discipline.slug);
    for (const section of discipline.sections) {
      assert.match(section.markdown, /## Introduction/);
      assert.match(section.markdown, /## Prerequisites/);
      assert.match(section.markdown, /## Installation/);
      assert.match(section.markdown, /## Configuration/);
      assert.match(section.markdown, /## Intermediate commands/);
      assert.match(section.markdown, /## Troubleshooting/);
      assert.match(section.markdown, /## Official documentation/);
      assert.match(section.markdown, /~~~sh[\s\S]+?~~~/);
      assert.ok(section.markdown.length > 700, `${discipline.slug}/${section.slug}`);
      assert.ok(!/\bTODO\b|placeholder content/i.test(section.markdown));
    }
  }
  for (const discipline of initialCheatsheetSeed) {
    assert.ok(Object.hasOwn(iconRegistry.icons, discipline.icon), discipline.icon);
    assert.equal(iconRegistry.disciplines[discipline.slug], discipline.icon);
  }
});

test("discipline icons accept registered keys and reject unregistered keys", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    await runMigrations(client);
    const saved = await createDiscipline(
      {
        slug: "icon-validation",
        title: "Icon validation",
        icon: "python",
        tags: ["Linux Administration", "linux   administration", "Cloud Security"],
      },
      client,
    );
    assert.equal(saved.icon, "python");
    const retrieved = await getDisciplineBySlug(
      saved.slug,
      { includeDrafts: true },
      client,
    );
    assert.equal(retrieved.icon, "python");
    assert.deepEqual(retrieved.tags, ["linux administration", "cloud security"]);
    const updated = await updateDiscipline(
      saved.id,
      { icon: "kali-linux", tags: ["networking", "Networking", "Wireshark"] },
      client,
    );
    assert.equal(updated.icon, "kali-linux");
    const updatedRecord = await getDisciplineBySlug(
      saved.slug,
      { includeDrafts: true },
      client,
    );
    assert.deepEqual(updatedRecord.tags, ["networking", "wireshark"]);
    await assert.rejects(
      createDiscipline(
        { slug: "invalid-icon", title: "Invalid icon", icon: "brand-that-does-not-exist" },
        client,
      ),
      /registered icon key/,
    );
    const cleared = await updateDiscipline(saved.id, { icon: "" }, client);
    assert.equal(cleared.icon, "");
  } finally {
    await client.close();
  }
});

test("cheatsheet seed is repeatable and leaves administrator edits unchanged", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    await runMigrations(client);
    const expectedSections = initialCheatsheetSeed.reduce(
      (count, discipline) => count + discipline.sections.length,
      0,
    );
    const firstSeed = await seedCheatsheetContent(initialCheatsheetSeed, client);
    assert.deepEqual(firstSeed, {
      disciplinesAdded: initialCheatsheetSeed.length,
      sectionsAdded: expectedSections,
    });

    const linux = await client.execute(
      "SELECT id FROM cheatsheet_disciplines WHERE slug = 'linux'",
    );
    await client.execute({
      sql: "UPDATE cheatsheet_disciplines SET title = ? WHERE id = ?",
      args: ["Maintained Linux title", linux.rows[0].id],
    });

    const secondSeed = await seedCheatsheetContent(initialCheatsheetSeed, client);
    assert.deepEqual(secondSeed, { disciplinesAdded: 0, sectionsAdded: 0 });
    const disciplines = await listDisciplines({}, client);
    assert.equal(disciplines.length, initialCheatsheetSeed.length);
    for (const seed of initialCheatsheetSeed) {
      const saved = disciplines.find((discipline) => discipline.slug === seed.slug);
      assert.ok(saved);
      assert.ok(seed.technologies.every((name) => saved.technologies.includes(name)));
    }
    assert.equal(
      disciplines.find((discipline) => discipline.slug === "linux").title,
      "Maintained Linux title",
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.sectionCount, 0),
      expectedSections,
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.commandCount, 0),
      initialCheatsheetSeed.reduce(
        (count, discipline) =>
          count +
          discipline.sections.reduce(
            (sectionCount, section) =>
              sectionCount + countCodeBlocks(section.markdown),
            0,
          ),
        0,
      ),
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.openSourceCount, 0),
      4,
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.tutorialCount, 0),
      0,
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.guideCount, 0),
      initialCheatsheetSeed.reduce(
        (count, discipline) =>
          count +
          discipline.sections.filter((section) =>
            ["procedure", "tutorial", "learning_path"].includes(section.kind),
          ).length,
        0,
      ),
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.commandSectionCount, 0),
      initialCheatsheetSeed.reduce(
        (count, discipline) =>
          count +
          discipline.sections.filter((section) => section.kind === "command").length,
        0,
      ),
    );
  } finally {
    await client.close();
  }
});
