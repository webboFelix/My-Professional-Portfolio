CREATE TABLE posts (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  slug_aliases_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(slug_aliases_json)),
  date TEXT NOT NULL,
  content TEXT,
  write_up TEXT,
  write_up_preview TEXT,
  excerpt TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  read_time INTEGER NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  cover_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX posts_published_date_idx ON posts(published, date DESC);
CREATE INDEX posts_slug_idx ON posts(slug);

CREATE TABLE labs (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL,
  content TEXT,
  write_up TEXT,
  write_up_preview TEXT,
  difficulty TEXT NOT NULL,
  platform TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  cover_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX labs_published_date_idx ON labs(published, date DESC);

CREATE TABLE projects (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  write_up TEXT,
  write_up_preview TEXT,
  github_link TEXT,
  live_link TEXT,
  technologies_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(technologies_json)),
  date TEXT NOT NULL,
  cover_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX projects_date_idx ON projects(date DESC);

CREATE TABLE contacts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  date TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0 CHECK (read IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX contacts_date_idx ON contacts(date DESC);

CREATE TABLE videos (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  cloudinary_url TEXT NOT NULL,
  cloudinary_public_id TEXT NOT NULL,
  duration INTEGER,
  thumbnail_url TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  date TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX videos_published_date_idx ON videos(published, date DESC);

CREATE TABLE documents (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  original_name TEXT NOT NULL,
  extension TEXT NOT NULL CHECK (extension IN ('md', 'pdf', 'ppt', 'pptx')),
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size >= 0),
  storage_provider TEXT NOT NULL DEFAULT 'cloudinary' CHECK (storage_provider = 'cloudinary'),
  cloudinary_url TEXT NOT NULL,
  preview_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  uploaded_at TEXT NOT NULL,
  modified_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);
CREATE INDEX documents_uploaded_at_idx ON documents(uploaded_at DESC);
