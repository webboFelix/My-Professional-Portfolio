CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE
    CHECK (
      email COLLATE BINARY = lower(trim(email)) COLLATE BINARY
      AND length(email) BETWEEN 3 AND 254
    ),
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 160),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('administrator', 'editor')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE UNIQUE INDEX users_single_administrator_idx
  ON users(role) WHERE role = 'administrator';

CREATE TABLE sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT,
  CHECK (expires_at > created_at)
);

CREATE INDEX sessions_user_id_idx ON sessions(user_id);
CREATE INDEX sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE auth_audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'administrator_created',
      'administrator_password_reset',
      'successful_login',
      'failed_login',
      'logout',
      'password_change',
      'session_revoked',
      'admin_action'
    )
  ),
  resource TEXT,
  action TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX auth_audit_events_user_created_idx
  ON auth_audit_events(user_id, created_at DESC);
CREATE INDEX auth_audit_events_type_created_idx
  ON auth_audit_events(event_type, created_at DESC);
