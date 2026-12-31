-- Psychotesty oddělení psychologie (letecký a zbrojní průkaz) a jejich potvrzení.
CREATE TABLE psych_tests (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,                    -- letecky | zbrojni
  subject_name TEXT NOT NULL,
  subject_key TEXT NOT NULL,             -- the name without accents, lower case
  subject_id TEXT NOT NULL DEFAULT '',   -- online ID, when started from a public request
  response_id TEXT,
  questions_json TEXT NOT NULL,          -- the drawn questions with shuffled options and points
  answers_json TEXT NOT NULL DEFAULT '{}',
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'passed', 'failed', 'cancelled')),
  score_json TEXT,
  record_id TEXT,                        -- the certificate in dept_records
  author_id TEXT NOT NULL,
  author_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  finished_at TEXT
);
CREATE INDEX idx_psych_tests_person ON psych_tests(subject_key, created_at);
CREATE INDEX idx_psych_tests_created ON psych_tests(created_at);

-- certificates are department records of two fixed kinds, issued only by a passed test
INSERT OR IGNORE INTO dept_record_types (id, department_id, name, prefix, subject_label, fields_json, visibility, price_mode, sort_order, created_at, updated_at)
VALUES
  ('psytest-letecky', 'psychology', 'Potvrzení o psychické způsobilosti — letecký průkaz', 'PSYL', 'Držitel', '[{"id":"kind","type":"text","label":"Pro účel"},{"id":"result","type":"text","label":"Výsledek"},{"id":"date","type":"date","label":"Datum vyšetření"}]', 'department', 'optional', 90, '2026-12-31T00:00:00.000Z', '2026-12-31T00:00:00.000Z'),
  ('psytest-zbrojni', 'psychology', 'Potvrzení o psychické způsobilosti — zbrojní průkaz', 'PSYZ', 'Držitel', '[{"id":"kind","type":"text","label":"Pro účel"},{"id":"result","type":"text","label":"Výsledek"},{"id":"date","type":"date","label":"Datum vyšetření"}]', 'department', 'optional', 91, '2026-12-31T00:00:00.000Z', '2026-12-31T00:00:00.000Z');
