-- Záznamy výjezdů: the final report of the XABCDE guide, saved when the
-- responder finishes a call. Immutable once saved; an admin can delete one.
-- Everyone with web access can read and search them.
CREATE TABLE call_records (
  id TEXT PRIMARY KEY,
  patient_name TEXT NOT NULL DEFAULT '',
  patient_sex TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  responder_id TEXT NOT NULL,
  responder_name TEXT NOT NULL,
  responder_callsign TEXT NOT NULL DEFAULT '',
  started_at TEXT,
  created_at TEXT NOT NULL,
  deceased INTEGER NOT NULL DEFAULT 0,
  outcome TEXT NOT NULL DEFAULT '',
  risk_flags TEXT NOT NULL DEFAULT '[]',
  assessment TEXT NOT NULL DEFAULT '[]',
  timeline TEXT NOT NULL DEFAULT '[]',
  report TEXT NOT NULL,
  -- lower-case, accent-free copies for searching
  search_patient TEXT NOT NULL DEFAULT '',
  search_responder TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_call_records_created ON call_records(created_at);
CREATE INDEX idx_call_records_responder ON call_records(responder_id, created_at);
