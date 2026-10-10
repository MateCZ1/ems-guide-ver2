-- "Zaměstnanci" in a department: a folder per member where the Chief keeps
-- notes and files about them. Each item is private to the department's
-- leadership unless the Chief shares it with that member.
CREATE TABLE department_member_items (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  kind TEXT NOT NULL,                 -- note | file
  title TEXT NOT NULL,
  content TEXT,                       -- note text (markdown)
  r2_key TEXT,
  filename TEXT,
  content_type TEXT,
  size INTEGER,
  shared INTEGER NOT NULL DEFAULT 0,  -- 1 = the member sees it in "Moje složka"
  created_at TEXT NOT NULL,
  created_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_department_member_items ON department_member_items(department_id, discord_id, created_at);
