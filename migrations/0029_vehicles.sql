-- Vozidla: fleet list managed by admins. Members only see vehicles they are
-- assigned to, directly or through their department / rank (roster tag).
CREATE TABLE vehicles (
  id TEXT PRIMARY KEY,
  callsign TEXT NOT NULL,
  model TEXT,
  plate TEXT,
  kind TEXT NOT NULL DEFAULT 'ambulance' CHECK (kind IN ('ambulance', 'qrv', 'helicopter', 'other')),
  topic_id TEXT,
  topic_title TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'service', 'retired')),
  note TEXT,
  image_key TEXT,
  image_type TEXT,
  image_name TEXT,
  last_notice_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);

-- scope: 'person' (ref = discord id), 'department' (ref = department id),
-- 'tag' (ref = roster tag). role 'lead' ("odpovídá za vůz") only for persons.
CREATE TABLE vehicle_assignments (
  vehicle_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('person', 'department', 'tag')),
  ref TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('lead', 'user')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (vehicle_id, scope, ref)
);
CREATE INDEX idx_vehicle_assignments_ref ON vehicle_assignments(scope, ref);
