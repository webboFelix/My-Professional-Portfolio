CREATE TABLE cheatsheet_documents (
  id TEXT PRIMARY KEY NOT NULL,
  discipline_id TEXT NOT NULL
    REFERENCES cheatsheet_disciplines(id) ON DELETE RESTRICT,
  section_id TEXT UNIQUE
    REFERENCES cheatsheet_sections(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  markdown_path TEXT NOT NULL UNIQUE,
  cloudinary_public_id TEXT UNIQUE,
  cloudinary_url TEXT CHECK (
    cloudinary_url IS NULL OR cloudinary_url LIKE 'https://res.cloudinary.com/%'
  ),
  resource_type TEXT NOT NULL DEFAULT 'raw' CHECK (resource_type = 'raw'),
  file_format TEXT NOT NULL DEFAULT 'md' CHECK (file_format = 'md'),
  content_hash TEXT CHECK (content_hash IS NULL OR length(content_hash) = 64),
  file_size INTEGER NOT NULL DEFAULT 0 CHECK (file_size >= 0),
  version TEXT,
  pending_content_hash TEXT
    CHECK (pending_content_hash IS NULL OR length(pending_content_hash) = 64),
  pending_file_size INTEGER CHECK (pending_file_size IS NULL OR pending_file_size >= 0),
  pending_version TEXT,
  pending_public_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'uploaded', 'failed')),
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  uploaded_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (discipline_id, slug),
  CHECK (
    status != 'uploaded' OR
    (cloudinary_public_id IS NOT NULL AND cloudinary_url IS NOT NULL AND uploaded_at IS NOT NULL)
  )
);

CREATE INDEX cheatsheet_documents_discipline_idx
  ON cheatsheet_documents(discipline_id, is_published, slug);
CREATE INDEX cheatsheet_documents_upload_status_idx
  ON cheatsheet_documents(status, updated_at);

CREATE TABLE cheatsheet_document_versions (
  id TEXT PRIMARY KEY NOT NULL,
  document_id TEXT NOT NULL
    REFERENCES cheatsheet_documents(id) ON DELETE RESTRICT,
  version TEXT NOT NULL,
  content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
  cloudinary_public_id TEXT NOT NULL UNIQUE,
  cloudinary_url TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size >= 0),
  uploaded_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (document_id, version)
);

CREATE INDEX cheatsheet_document_versions_document_idx
  ON cheatsheet_document_versions(document_id, uploaded_at DESC);

UPDATE cheatsheet_disciplines
SET title = 'Cloud & Cloud Security',
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'cloud-computing' AND title = 'Cloud Computing';

UPDATE cheatsheet_sections
SET tags_json = json_insert(tags_json, '$[#]', 'open-source'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE (discipline_id, slug) IN (
  SELECT d.id, s.slug
  FROM cheatsheet_sections s
  JOIN cheatsheet_disciplines d ON d.id = s.discipline_id
  WHERE (d.slug = 'networking' AND s.slug = 'pcap-review')
     OR (d.slug = 'cloud-computing' AND s.slug IN ('aws-cli-identity', 'azure-cli-inventory'))
     OR (d.slug = 'penetration-testing' AND s.slug = 'nmap-local-inventory')
)
AND NOT EXISTS (
  SELECT 1
  FROM json_each(cheatsheet_sections.tags_json) AS tag
  WHERE lower(tag.value) IN ('open-source', 'open source', 'oss')
);
