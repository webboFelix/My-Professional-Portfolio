CREATE TABLE cheatsheet_disciplines (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  overview_md TEXT NOT NULL DEFAULT '',
  objectives_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(objectives_json)),
  prerequisites_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(prerequisites_json)),
  technologies_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(technologies_json)),
  resources_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(resources_json)),
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  icon TEXT NOT NULL DEFAULT 'shield',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX cheatsheet_disciplines_public_order_idx
  ON cheatsheet_disciplines(published, sort_order, title);

CREATE TABLE cheatsheet_sections (
  id TEXT PRIMARY KEY NOT NULL,
  discipline_id TEXT NOT NULL
    REFERENCES cheatsheet_disciplines(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL CHECK (
    kind IN ('topic', 'command', 'configuration', 'procedure', 'tool', 'tutorial', 'learning_path')
  ),
  content_md TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'Cross-platform',
  difficulty TEXT NOT NULL DEFAULT 'Beginner',
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  related_slugs_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(related_slugs_json)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  version TEXT NOT NULL DEFAULT '1.0',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (discipline_id, slug)
);

CREATE INDEX cheatsheet_sections_discipline_order_idx
  ON cheatsheet_sections(discipline_id, published, sort_order, title);
CREATE INDEX cheatsheet_sections_kind_idx
  ON cheatsheet_sections(kind, published);
