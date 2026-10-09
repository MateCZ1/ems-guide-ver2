-- Interní předpisy: chapters of the internal rules, written and edited on
-- the web by super admins, readable by every member.
CREATE TABLE internal_rules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
