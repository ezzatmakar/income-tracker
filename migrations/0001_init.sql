-- Incentive Tracker schema (v1)

CREATE TABLE projects (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  project_type    TEXT NOT NULL CHECK (project_type IN (
                    'eCommerce WP','eCommerce Titan','Corporate WP',
                    'Corporate Strapi','Custom App'
                  )),
  incentive_percentage REAL NOT NULL,        -- 0.10, 0.15, 0.20 (editable)
  retainer_amount REAL NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'GBP',
  start_date      TEXT NOT NULL,             -- ISO date YYYY-MM-DD
  end_date        TEXT,
  status          TEXT NOT NULL CHECK (status IN ('Active','Pending','Paused','Churned')),
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_type   ON projects(project_type);

CREATE TABLE monthly_entries (
  project_id        TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  year              INTEGER NOT NULL,
  month             INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  retainer_override REAL,                    -- null => use projects.retainer_amount
  is_billed         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, year, month)
);

CREATE INDEX idx_entries_year ON monthly_entries(year);

CREATE TABLE fixed_costs (
  year         INTEGER NOT NULL,
  month        INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  basic_salary REAL NOT NULL DEFAULT 40000,
  sales_bounce REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (year, month)
);

CREATE TABLE year_locks (
  year      INTEGER PRIMARY KEY,
  locked_at TEXT NOT NULL DEFAULT (datetime('now'))
);
