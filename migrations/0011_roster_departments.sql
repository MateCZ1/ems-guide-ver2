CREATE TABLE roster_departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_roster_departments_order ON roster_departments(sort_order);

ALTER TABLE roster_members ADD COLUMN department_id TEXT;
ALTER TABLE roster_members ADD COLUMN is_chief INTEGER NOT NULL DEFAULT 0;

INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES
  ('air-ambulance', 'Air Ambulance', 10, '2026-09-22T00:00:00.000Z'),
  ('surgery', 'Surgery', 20, '2026-09-22T00:00:00.000Z'),
  ('cardiology', 'Cardiology', 30, '2026-09-22T00:00:00.000Z'),
  ('medical-examiner', 'Medical Examiner', 40, '2026-09-22T00:00:00.000Z'),
  ('gynecology', 'Gynecology', 50, '2026-09-22T00:00:00.000Z'),
  ('oncology', 'Oncology', 60, '2026-09-22T00:00:00.000Z'),
  ('neurology', 'Neurology', 70, '2026-09-22T00:00:00.000Z'),
  ('psychology', 'Psychology', 80, '2026-09-22T00:00:00.000Z'),
  ('veterinary', 'Veterinary', 90, '2026-09-22T00:00:00.000Z');
