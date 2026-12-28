CREATE TABLE certificates (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  description TEXT,
  credential_id TEXT,
  credential_url TEXT,
  certificate_file_url TEXT,
  certificate_file_key TEXT,
  thumbnail_url TEXT,
  issue_date TEXT NOT NULL,
  expiry_date TEXT,
  does_not_expire INTEGER NOT NULL DEFAULT 0 CHECK (does_not_expire IN (0, 1)),
  skills_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(skills_json)),
  category TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  verification_status TEXT NOT NULL DEFAULT 'not_provided'
    CHECK (verification_status IN ('not_provided', 'link_available', 'manually_verified', 'unavailable')),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (does_not_expire = 0 OR expiry_date IS NULL)
);

CREATE INDEX certificates_public_order_idx
  ON certificates(status, is_featured DESC, display_order, issue_date DESC);
CREATE INDEX certificates_issuer_idx ON certificates(issuer);
CREATE INDEX certificates_category_idx ON certificates(category);
