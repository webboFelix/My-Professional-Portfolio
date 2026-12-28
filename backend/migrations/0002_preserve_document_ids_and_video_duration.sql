ALTER TABLE documents ADD COLUMN cloudinary_public_id TEXT;
ALTER TABLE documents ADD COLUMN preview_public_id TEXT;

CREATE TABLE videos_with_real_duration (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  cloudinary_url TEXT NOT NULL,
  cloudinary_public_id TEXT NOT NULL,
  duration REAL,
  thumbnail_url TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
  date TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  legacy_permissions_json TEXT
);

INSERT INTO videos_with_real_duration (
  id, title, slug, description, cloudinary_url, cloudinary_public_id,
  duration, thumbnail_url, tags_json, date, published, created_at, updated_at,
  legacy_permissions_json
)
SELECT
  id, title, slug, description, cloudinary_url, cloudinary_public_id,
  duration, thumbnail_url, tags_json, date, published, created_at, updated_at,
  legacy_permissions_json
FROM videos;

DROP TABLE videos;
ALTER TABLE videos_with_real_duration RENAME TO videos;
CREATE INDEX videos_published_date_idx ON videos(published, date DESC);
