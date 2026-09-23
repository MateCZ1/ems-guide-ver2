CREATE TABLE department_section_attachments (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  uploaded_by_id TEXT,
  uploaded_by_name TEXT,
  uploaded_at TEXT NOT NULL
);
CREATE INDEX idx_dept_section_attachments_section ON department_section_attachments(section_id);
