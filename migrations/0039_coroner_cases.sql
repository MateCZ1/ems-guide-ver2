-- Záznamy o úmrtí (soudnělékařská pitevní zpráva): an optional department
-- section, used by the coroners. Only that department's members and admins
-- see the cases; a case is editable until the coroner closes it (admins can
-- edit even then). The form's fields live as JSON in `data`.
ALTER TABLE roster_departments ADD COLUMN coroner_enabled INTEGER NOT NULL DEFAULT 0;

CREATE TABLE coroner_cases (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  case_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open', -- open, closed
  deceased_name TEXT,
  manner TEXT,
  data TEXT NOT NULL DEFAULT '{}',
  search TEXT NOT NULL DEFAULT '',
  created_by_id TEXT NOT NULL,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL,
  closed_by_id TEXT,
  closed_by_name TEXT,
  closed_at TEXT
);
CREATE INDEX idx_coroner_cases_department ON coroner_cases(department_id, created_at);

CREATE TABLE coroner_case_photos (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  caption TEXT,
  uploaded_by_name TEXT,
  uploaded_at TEXT NOT NULL
);
CREATE INDEX idx_coroner_case_photos_case ON coroner_case_photos(case_id, uploaded_at);

CREATE TABLE coroner_case_history (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT,
  action TEXT NOT NULL, -- create, update, close, reopen, photo_add, photo_delete
  fields TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_coroner_case_history_case ON coroner_case_history(case_id, created_at);
