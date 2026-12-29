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
  commandCount: number;
  toolCount: number;
  configurationCount: number;
  sections: CheatsheetSection[];
}

export type CheatsheetDisciplineSummary = Omit<CheatsheetDiscipline, "sections">;
