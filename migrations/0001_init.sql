-- Incentive Tracker schema (v1, multi-user)

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,        -- pbkdf2$<iter>$<salt-hex>$<hash-hex>
  display_name  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  token      TEXT PRIMARY KEY,         -- 32-byte hex
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_user    ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

CREATE TABLE projects (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                 TEXT NOT NULL,
  project_type         TEXT NOT NULL CHECK (project_type IN (
                         'eCommerce WP','eCommerce Titan','Corporate WP',
                         'Corporate Strapi','Custom App'
                       )),
  incentive_percentage REAL NOT NULL,
  retainer_amount      REAL NOT NULL,
  currency             TEXT NOT NULL DEFAULT 'GBP',
  start_date           TEXT NOT NULL,
  end_date             TEXT,
  status               TEXT NOT NULL CHECK (status IN ('Active','Pending','Paused','Churned')),
  notes                TEXT,
  created_at           TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_projects_user   ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_type   ON projects(project_type);

CREATE TABLE monthly_entries (
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id        TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  year              INTEGER NOT NULL,
  month             INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  retainer_override REAL,
  is_billed         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, year, month)
);

CREATE INDEX idx_entries_user_year ON monthly_entries(user_id, year);

CREATE TABLE fixed_costs (
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year         INTEGER NOT NULL,
  month        INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  basic_salary REAL NOT NULL DEFAULT 40000,
  sales_bounce REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, year, month)
);

CREATE TABLE year_locks (
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year      INTEGER NOT NULL,
  locked_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, year)
);
