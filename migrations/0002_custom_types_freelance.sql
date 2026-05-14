-- Per-user project type definitions (replaces hard-coded enum)
CREATE TABLE project_types (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name               TEXT NOT NULL,
  default_percentage REAL NOT NULL,
  sort_order         INTEGER NOT NULL DEFAULT 0,
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, name)
);
CREATE INDEX idx_project_types_user ON project_types(user_id);

-- Ad-hoc freelance / one-off income entries
CREATE TABLE freelance_entries (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year        INTEGER NOT NULL,
  month       INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  description TEXT NOT NULL,
  amount      REAL NOT NULL,
  is_paid     INTEGER NOT NULL DEFAULT 0,
  occurred_on TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_freelance_user_year ON freelance_entries(user_id, year);

-- Drop the CHECK constraint on projects.project_type via the SQLite
-- table-recreate dance. monthly_entries holds an FK to projects, so we
-- snapshot it, drop it, recreate projects, then restore monthly_entries.

CREATE TABLE _entries_backup AS SELECT * FROM monthly_entries;
DROP TABLE monthly_entries;

CREATE TABLE projects_new (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                 TEXT NOT NULL,
  project_type         TEXT NOT NULL,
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
INSERT INTO projects_new SELECT * FROM projects;
DROP TABLE projects;
ALTER TABLE projects_new RENAME TO projects;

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
INSERT INTO monthly_entries SELECT * FROM _entries_backup;
DROP TABLE _entries_backup;

CREATE INDEX idx_entries_user_year ON monthly_entries(user_id, year);

-- Seed the original 5 types as defaults for every existing user.
INSERT INTO project_types (id, user_id, name, default_percentage, sort_order)
SELECT lower(hex(randomblob(16))), id, 'eCommerce WP',      0.20, 1 FROM users
UNION ALL
SELECT lower(hex(randomblob(16))), id, 'eCommerce Titan',   0.20, 2 FROM users
UNION ALL
SELECT lower(hex(randomblob(16))), id, 'Corporate WP',      0.10, 3 FROM users
UNION ALL
SELECT lower(hex(randomblob(16))), id, 'Corporate Strapi',  0.15, 4 FROM users
UNION ALL
SELECT lower(hex(randomblob(16))), id, 'Custom App',        0.15, 5 FROM users;
