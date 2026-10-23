-- Lékařské záznamy: documents a doctor issues to a patient (operation report,
-- discharge summary, medical report, sick note). Public on a link without login
-- (/zaznam/<token>) or found by their ID on /zaznam. Who may issue: leadership,
-- and employees from a minimum rank up (bot_config 'medical_records_min_position').
CREATE TABLE medical_records (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,                 -- SAMS-LZ-2026-001
  code TEXT NOT NULL UNIQUE,                   -- ABCD-1234, for looking it up
  public_token TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,                          -- surgery | discharge | report | sickleave
  patient_name TEXT NOT NULL,
  patient_birth TEXT,                          -- YYYY-MM-DD
  department_id TEXT,
  department_name TEXT,
  fields_json TEXT NOT NULL DEFAULT '{}',
  issued_by_id TEXT NOT NULL,
  issued_by_name TEXT NOT NULL,
  issued_by_role TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  edited_by_name TEXT,
  edited_at TEXT,
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  cancel_reason TEXT
);
CREATE INDEX idx_medical_records_created ON medical_records(created_at);
CREATE INDEX idx_medical_records_patient ON medical_records(patient_name);
