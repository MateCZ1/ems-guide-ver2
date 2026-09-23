CREATE TABLE department_section_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_by_id TEXT,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_department_section_history_section ON department_section_history(section_id, id);
