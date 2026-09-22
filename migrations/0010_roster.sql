CREATE TABLE roster_positions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tag TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_roster_positions_tag ON roster_positions(tag);

CREATE TABLE roster_members (
  discord_id TEXT PRIMARY KEY,
  tag TEXT NOT NULL,
  number INTEGER NOT NULL,
  full_name TEXT NOT NULL,
  ic_number TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  assigned_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_roster_members_tag ON roster_members(tag, number);

INSERT INTO roster_positions (id, name, tag, sort_order, created_at) VALUES
  ('hospital-director', 'Hospital Director', 'Director', 10, '2026-09-22T00:00:00.000Z'),
  ('deputy-director', 'Deputy Director', 'Director', 20, '2026-09-22T00:00:00.000Z'),
  ('assistant-director', 'Assistant Director', 'Head', 30, '2026-09-22T00:00:00.000Z'),
  ('attending-physician', 'Attending Physician', 'AMT', 40, '2026-09-22T00:00:00.000Z'),
  ('resident-doctor', 'Resident Doctor', 'RES', 50, '2026-09-22T00:00:00.000Z'),
  ('intern-doctor', 'Intern Doctor', 'Medic', 60, '2026-09-22T00:00:00.000Z'),
  ('supervisory-paramedic', 'Supervisory Paramedic', 'SPM', 70, '2026-09-22T00:00:00.000Z'),
  ('advanced-paramedic', 'Advanced Paramedic', 'APM', 80, '2026-09-22T00:00:00.000Z'),
  ('paramedic', 'Paramedic', 'PM', 90, '2026-09-22T00:00:00.000Z'),
  ('advanced-emt', 'Advanced EMT', 'AEMT', 100, '2026-09-22T00:00:00.000Z'),
  ('emt', 'EMT', 'EMT', 110, '2026-09-22T00:00:00.000Z');
