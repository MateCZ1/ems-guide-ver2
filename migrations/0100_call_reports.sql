-- Zápisy výjezdů: a quick structured record of a call written after it (not the
-- XABCDE guide's call_records). The author and the crew they pick each get the
-- call bonus. Internal by default; leadership can publish one on a link
-- (public_token is set only while it is public).
CREATE TABLE call_reports (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,                 -- SAMS-VJ-2026-001
  public_token TEXT UNIQUE,
  patient_name TEXT NOT NULL DEFAULT '',       -- '' = unknown person
  patient_sex TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  occurred_at TEXT NOT NULL,                   -- YYYY-MM-DDTHH:MM (Prague)
  reason TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL DEFAULT '',
  answers_json TEXT NOT NULL DEFAULT '{}',
  team_json TEXT NOT NULL DEFAULT '[]',        -- [{ id, name, callsign }] besides the author
  description TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_callsign TEXT NOT NULL DEFAULT '',
  search_text TEXT NOT NULL DEFAULT '',        -- lower-case, accent-free patient, place, crew
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  edited_at TEXT,
  edited_by_name TEXT,
  published_at TEXT,
  published_by_name TEXT,
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  cancel_reason TEXT
);
CREATE INDEX idx_call_reports_created ON call_reports(created_at);
CREATE INDEX idx_call_reports_author ON call_reports(author_id, created_at);
