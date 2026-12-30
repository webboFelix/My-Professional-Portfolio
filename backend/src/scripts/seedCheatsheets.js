import { randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { getDatabaseClient } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";

export async function seedCheatsheetContent(
  disciplines = initialCheatsheetSeed,
  client = getDatabaseClient(),
) {
  let disciplinesAdded = 0;
  let sectionsAdded = 0;
  const now = new Date().toISOString();

  for (const discipline of disciplines) {
    const insertedDiscipline = await client.execute({
      sql: `INSERT INTO cheatsheet_disciplines (
          id, slug, title, description, overview_md, objectives_json,
          prerequisites_json, technologies_json, resources_json, tags_json,
          icon, sort_order, published, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO NOTHING`,
      args: [
        randomUUID(),
        discipline.slug,
        discipline.title,
        discipline.description,
        discipline.overview,
        JSON.stringify(discipline.objectives),
        JSON.stringify(discipline.prerequisites),
        JSON.stringify(discipline.technologies),
        JSON.stringify(discipline.resources),
        JSON.stringify(discipline.tags),
        discipline.icon,
        discipline.sortOrder,
        Number(discipline.published),
        now,
        now,
      ],
    });
    disciplinesAdded += insertedDiscipline.rowsAffected;

    const parent = await client.execute({
      sql: "SELECT id, technologies_json FROM cheatsheet_disciplines WHERE slug = ?",
      args: [discipline.slug],
    });
    const disciplineId = parent.rows[0]?.id;
    if (!disciplineId) {
      throw new Error(`Could not resolve seeded discipline: ${discipline.slug}`);
    }
    let existingTechnologies;
    try {
      existingTechnologies = JSON.parse(parent.rows[0].technologies_json);
    } catch {
      throw new Error(`Stored technologies are invalid for ${discipline.slug}.`);
    }
    if (
      !Array.isArray(existingTechnologies) ||
      !existingTechnologies.every((item) => typeof item === "string")
    ) {
      throw new Error(`Stored technologies are invalid for ${discipline.slug}.`);
    }
    const mergedTechnologies = [...new Set([
      ...existingTechnologies,
      ...discipline.technologies,
    ])];
    if (mergedTechnologies.length !== existingTechnologies.length) {
      await client.execute({
        sql: "UPDATE cheatsheet_disciplines SET technologies_json = ?, updated_at = ? WHERE id = ?",
        args: [JSON.stringify(mergedTechnologies), now, disciplineId],
      });
    }

    for (const section of discipline.sections) {
      const insertedSection = await client.execute({
        sql: `INSERT INTO cheatsheet_sections (
            id, discipline_id, slug, title, summary, kind, content_md, platform,
            difficulty, tags_json, related_slugs_json, sort_order, version,
            published, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(discipline_id, slug) DO NOTHING`,
        args: [
          randomUUID(),
          disciplineId,
          section.slug,
          section.title,
          section.summary,
          section.kind,
          section.markdown,
          section.platform,
          section.difficulty,
          JSON.stringify(section.tags),
          JSON.stringify(section.relatedSlugs),
          section.sortOrder,
          section.version,
          Number(section.published),
          now,
          now,
        ],
      });
      sectionsAdded += insertedSection.rowsAffected;
    }
  }

  return { disciplinesAdded, sectionsAdded };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const client = getDatabaseClient();
  try {
    await runMigrations(client);
    const result = await seedCheatsheetContent(initialCheatsheetSeed, client);
    console.log(
      `Cheatsheet seed complete: ${result.disciplinesAdded} disciplines and ${result.sectionsAdded} subsections added. Existing content was left unchanged.`,
    );
  } catch (error) {
    console.error(
      `Cheatsheet seed failed (${error instanceof Error ? error.message : "unknown error"}).`,
    );
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}
