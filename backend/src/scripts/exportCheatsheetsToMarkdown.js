import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { initialCheatsheetSeed } from "../data/cheatsheetSeed.js";

const defaultOutput = fileURLToPath(
  new URL("../../../content/cheatsheets/", import.meta.url),
);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function yamlString(value) {
  return JSON.stringify(String(value));
}

function yamlList(values) {
  return values.length
    ? values.map((value) => `  - ${yamlString(value)}`).join("\n")
    : "  []";
}

function frontmatter({
  title,
  slug,
  discipline,
  category,
  description,
  difficulty,
  platforms,
  tags,
  published,
  updatedAt,
}) {
  return [
    "---",
    `title: ${yamlString(title)}`,
    `slug: ${yamlString(slug)}`,
    `discipline: ${yamlString(discipline)}`,
    `category: ${yamlString(category)}`,
    `description: ${yamlString(description)}`,
    `difficulty: ${yamlString(difficulty)}`,
    "platforms:",
    yamlList(platforms),
    "tags:",
    yamlList(tags),
    `version: "1.0.0"`,
    `status: ${published ? "published" : "draft"}`,
    `updated_at: ${yamlString(updatedAt)}`,
    "---",
    "",
  ].join("\n");
}

function safeSlug(value, label) {
  if (typeof value !== "string" || !slugPattern.test(value)) {
    throw new TypeError(`${label} must be a lowercase slug.`);
  }
  return value;
}

function renderIndex(discipline, updatedAt) {
  const metadata = frontmatter({
    title: `${discipline.title} overview`,
    slug: "index",
    discipline: discipline.slug,
    category: "overview",
    description: discipline.description,
    difficulty: "reference",
    platforms: discipline.technologies,
    tags: discipline.tags,
    published: true,
    updatedAt,
  });
  const sections = [
    `# ${discipline.title}`,
    discipline.overview,
    "## Learning objectives",
    ...discipline.objectives.map((item) => `- ${item}`),
    "## Prerequisites",
    ...discipline.prerequisites.map((item) => `- ${item}`),
    "## Official references",
    ...discipline.resources.map((resource) => `- [${resource.title}](${resource.url})`),
  ];
  return `${metadata}${sections.join("\n\n")}\n`;
}

function renderSection(discipline, section, updatedAt) {
  const metadata = frontmatter({
    title: section.title,
    slug: section.slug,
    discipline: discipline.slug,
    category: section.kind,
    description: section.summary,
    difficulty: section.difficulty,
    platforms: [section.platform],
    tags: section.tags,
    published: true,
    updatedAt,
  });
  return `${metadata}${section.markdown.trim()}\n`;
}

async function createIfMissing(filePath, contents) {
  await mkdir(path.dirname(filePath), { recursive: true });
  try {
    await writeFile(filePath, contents, { encoding: "utf8", flag: "wx" });
    return "created";
  } catch (error) {
    if (error?.code === "EEXIST") return "preserved";
    throw error;
  }
}

export async function exportCheatsheetMarkdown(
  seed = initialCheatsheetSeed,
  outputDirectory = defaultOutput,
  updatedAt = new Date().toISOString().slice(0, 10),
) {
  const totals = { discovered: 0, created: 0, preserved: 0 };
  for (const discipline of seed) {
    const disciplineSlug = safeSlug(discipline.slug, "discipline slug");
    const directory = path.join(outputDirectory, disciplineSlug);
    const documents = [
      {
        slug: "index",
        contents: renderIndex(discipline, updatedAt),
      },
      ...discipline.sections.map((section) => ({
        slug: safeSlug(section.slug, "section slug"),
        contents: renderSection(discipline, section, updatedAt),
      })),
    ];

    for (const document of documents) {
      totals.discovered += 1;
      const result = await createIfMissing(
        path.join(directory, `${document.slug}.md`),
        document.contents,
      );
      totals[result] += 1;
    }
  }
  return totals;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  exportCheatsheetMarkdown()
    .then((report) => {
      console.log(
        `Markdown export complete: ${report.discovered} discovered, ${report.created} created, ${report.preserved} existing files preserved.`,
      );
    })
    .catch((error) => {
      console.error(`Markdown export failed: ${error.message}`);
      process.exitCode = 1;
    });
}
