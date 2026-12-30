ALTER TABLE cheatsheet_documents
  ADD COLUMN pending_content_hash TEXT
  CHECK (pending_content_hash IS NULL OR length(pending_content_hash) = 64);

ALTER TABLE cheatsheet_documents
  ADD COLUMN pending_file_size INTEGER
  CHECK (pending_file_size IS NULL OR pending_file_size >= 0);

ALTER TABLE cheatsheet_documents
  ADD COLUMN pending_version TEXT;

ALTER TABLE cheatsheet_documents
  ADD COLUMN pending_public_id TEXT;

CREATE UNIQUE INDEX cheatsheet_documents_pending_public_id_idx
  ON cheatsheet_documents(pending_public_id);
