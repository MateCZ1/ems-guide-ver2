-- Záznamy oddělení: a department's own kinds of records (e.g. Psychologický posudek).
-- The Chief designs the form (fields_json); each record keeps a copy of the form it was
-- written with, so a later change of the form doesn't rewrite old records.
CREATE TABLE dept_record_types (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,              -- the number: PSY-2026-001
  subject_label TEXT NOT NULL DEFAULT '', -- "Posuzovaná osoba"; empty = the record is about no one
  fields_json TEXT NOT NULL DEFAULT '[]',
  write_ranks TEXT,                  -- department ranks that may write (JSON list); NULL = every member
  visibility TEXT NOT NULL DEFAULT 'department', -- 'department' | 'author' (author + leaders only)
  price_mode TEXT NOT NULL DEFAULT 'off',        -- 'off' | 'optional' | 'required' (the Chief decides)
  bonus_amount INTEGER NOT NULL DEFAULT 0,       -- $ per record for its author; set by a super admin only
  archived INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX idx_dept_record_types_prefix ON dept_record_types(prefix);
CREATE INDEX idx_dept_record_types_department ON dept_record_types(department_id);

CREATE TABLE dept_records (
  id TEXT PRIMARY KEY,
  type_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  number TEXT NOT NULL UNIQUE,
  subject_name TEXT NOT NULL DEFAULT '',
  form_json TEXT NOT NULL,           -- { name, subjectLabel, fields } as the form was when written
  values_json TEXT NOT NULL DEFAULT '{}',
  price_json TEXT,
  author_id TEXT NOT NULL,
  author_name TEXT,
  author_callsign TEXT,
  bonus_amount INTEGER NOT NULL DEFAULT 0, -- the type's bonus when the record was written
  bonus_excluded INTEGER NOT NULL DEFAULT 0,
  bonus_note TEXT,
  search_text TEXT NOT NULL DEFAULT '',
  public_token TEXT,
  published_at TEXT,
  published_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  edited_at TEXT,
  edited_by_name TEXT,
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  cancel_reason TEXT
);
CREATE INDEX idx_dept_records_type ON dept_records(type_id, created_at);
CREATE INDEX idx_dept_records_department ON dept_records(department_id, created_at);
CREATE INDEX idx_dept_records_bonus ON dept_records(created_at) WHERE bonus_amount > 0;
CREATE UNIQUE INDEX idx_dept_records_token ON dept_records(public_token) WHERE public_token IS NOT NULL;
