CREATE TABLE department_sections (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by_id TEXT,
  created_by_name TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_department_sections_dept ON department_sections(department_id, sort_order);
