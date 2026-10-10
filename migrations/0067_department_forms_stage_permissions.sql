-- Department forms (the Chief builds e.g. an operation protocol, members fill
-- it in, the Chief reviews), a permission granted automatically when a
-- member completes a Postup phase.
CREATE TABLE department_forms (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  fields TEXT NOT NULL DEFAULT '[]',   -- JSON [{key,label,type,required,options}]
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_department_forms_dept ON department_forms(department_id, sort_order);

CREATE TABLE department_form_entries (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name TEXT,
  form_title TEXT NOT NULL,
  fields TEXT NOT NULL,                -- snapshot of the form's fields when filled in
  answers TEXT NOT NULL,               -- JSON {key: value}
  status TEXT NOT NULL DEFAULT 'new',  -- new | checked | returned
  review_note TEXT,
  reviewed_by_name TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_department_form_entries_dept ON department_form_entries(department_id, created_at);
CREATE INDEX idx_department_form_entries_author ON department_form_entries(author_id, created_at);

-- a permission given automatically once every task of this Postup phase is done
ALTER TABLE department_permissions ADD COLUMN stage TEXT;
