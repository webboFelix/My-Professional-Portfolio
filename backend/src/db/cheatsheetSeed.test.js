import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@libsql/client";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";
import { runMigrations } from "./migrate.js";
import { countCodeBlocks, listDisciplines } from "./cheatsheetRepository.js";
import { seedCheatsheetContent } from "../scripts/seedCheatsheets.js";

test("cheatsheet seed is repeatable and leaves administrator edits unchanged", async () => {
  const client = createClient({ url: ":memory:" });
  try {
    await runMigrations(client);
    const firstSeed = await seedCheatsheetContent(initialCheatsheetSeed, client);
    assert.deepEqual(firstSeed, { disciplinesAdded: 8, sectionsAdded: 24 });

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
    assert.equal(disciplines.length, 8);
    assert.equal(
      disciplines.find((discipline) => discipline.slug === "linux").title,
      "Maintained Linux title",
    );
    assert.equal(
      disciplines.reduce((count, discipline) => count + discipline.sectionCount, 0),
      24,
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
  } finally {
    await client.close();
  }
});
