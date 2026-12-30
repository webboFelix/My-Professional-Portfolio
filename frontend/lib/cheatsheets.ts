import api from "./api";

export type CheatsheetKind =
  | "topic"
  | "command"
  | "configuration"
  | "procedure"
  | "tool"
  | "tutorial"
  | "learning_path";

export interface CheatsheetResource {
  title: string;
  url: string;
}

export interface CheatsheetSection {
  id: string;
  disciplineId: string;
  disciplineSlug: string;
  disciplineTitle: string;
  slug: string;
  title: string;
  summary: string;
  kind: CheatsheetKind;
  content: string;
  platform: string;
  difficulty: string;
  tags: string[];
  relatedSlugs: string[];
  sortOrder: number;
  version: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  commandCount: number;
}

export type CheatsheetListEntry = Omit<CheatsheetSection, "content">;

export interface CheatsheetDiscipline {
  id: string;
  slug: string;
  title: string;
  description: string;
  overview: string;
  objectives: string[];
  prerequisites: string[];
  technologies: string[];
  resources: CheatsheetResource[];
  tags: string[];
  icon: string;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  sectionCount: number;
  commandSectionCount: number;
  commandCount: number;
  toolCount: number;
  configurationCount: number;
  tutorialCount: number;
  guideCount: number;
  openSourceCount: number;
  sections: CheatsheetSection[];
}

export interface CheatsheetSearchResult {
  type: CheatsheetKind | "discipline";
  id?: string;
  slug: string;
  title: string;
  description: string;
  disciplineSlug: string;
  disciplineTitle?: string;
  platform?: string;
  score: number;
}

export async function listCheatsheetDisciplines() {
  const response = await api.get<CheatsheetDiscipline[]>("/api/cheatsheets");
  if (!Array.isArray(response.data)) {
    throw new TypeError("The cheatsheet catalog response must be a list.");
  }
  return response.data;
}

export async function getCheatsheetDiscipline(slug: string) {
  const response = await api.get<CheatsheetDiscipline>(
    `/api/cheatsheets/${encodeURIComponent(slug)}`,
  );
  return response.data;
}

export async function searchCheatsheets(query: string, signal?: AbortSignal) {
  const response = await api.get<{ results: CheatsheetSearchResult[] }>(
    "/api/cheatsheets/search",
    { params: { q: query }, signal },
  );
  return response.data.results;
}

export async function listCheatsheetEntries(
  kind: CheatsheetKind,
  page = 1,
  signal?: AbortSignal,
) {
  const response = await api.get<{
    items: CheatsheetListEntry[];
    total: number;
    page: number;
    limit: number;
  }>("/api/cheatsheets/entries", {
    params: { kind, page, limit: 50 },
    signal,
  });
  return response.data;
}
