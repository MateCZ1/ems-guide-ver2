-- Zdravotní prohlídky k leteckému a zbrojnímu průkazu (dělá oddělení psychologie).
CREATE TABLE license_exams (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,                  -- letecky | zbrojni
  subject_name TEXT NOT NULL,
  subject_key TEXT NOT NULL,           -- the name without accents, lower case
  subject_id TEXT NOT NULL DEFAULT '', -- online ID, when started from a public request
  values_json TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('fit', 'limited', 'unfit')),
  reasons_json TEXT NOT NULL DEFAULT '[]',
  note TEXT,
  record_id TEXT,                      -- the certificate in dept_records
  author_id TEXT NOT NULL,
  author_name TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_license_exams_person ON license_exams(subject_key, created_at);
CREATE INDEX idx_license_exams_created ON license_exams(created_at);

-- the "psytest-" prefix keeps these kinds locked in Záznamy
INSERT OR IGNORE INTO dept_record_types (id, department_id, name, prefix, subject_label, fields_json, visibility, price_mode, sort_order, created_at, updated_at)
VALUES
  ('psytest-zdrav-letecky', 'psychology', 'Potvrzení o zdravotní způsobilosti — letecký průkaz', 'ZDRL', 'Držitel', '[{"id":"kind","type":"text","label":"Pro účel"},{"id":"result","type":"text","label":"Výsledek"},{"id":"date","type":"date","label":"Datum vyšetření"}]', 'department', 'optional', 92, '2026-12-31T00:00:00.000Z', '2026-12-31T00:00:00.000Z'),
  ('psytest-zdrav-zbrojni', 'psychology', 'Potvrzení o zdravotní způsobilosti — zbrojní průkaz', 'ZDRZ', 'Držitel', '[{"id":"kind","type":"text","label":"Pro účel"},{"id":"result","type":"text","label":"Výsledek"},{"id":"date","type":"date","label":"Datum vyšetření"}]', 'department', 'optional', 93, '2026-12-31T00:00:00.000Z', '2026-12-31T00:00:00.000Z');
