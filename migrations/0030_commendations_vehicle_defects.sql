-- Pochvaly: a new kind in discipline_records. SQLite can't change a CHECK
-- constraint in place, so the table is rebuilt with every row kept.
CREATE TABLE discipline_records_new (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('note', 'reprimand', 'warning', 'commendation')),
  reason TEXT NOT NULL,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  revoked_at TEXT,
  revoked_by_id TEXT,
  revoked_by_name TEXT
);
INSERT INTO discipline_records_new (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at, revoked_at, revoked_by_id, revoked_by_name)
  SELECT id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at, revoked_at, revoked_by_id, revoked_by_name FROM discipline_records;
DROP TABLE discipline_records;
ALTER TABLE discipline_records_new RENAME TO discipline_records;
CREATE INDEX idx_discipline_records_member ON discipline_records(discord_id);

-- Závady vozidel: reported by anyone assigned to the vehicle, marked fixed by
-- whoever repairs it; the history stays with the vehicle.
CREATE TABLE vehicle_defects (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT NOT NULL,
  description TEXT NOT NULL,
  reported_by_id TEXT,
  reported_by_name TEXT,
  reported_at TEXT NOT NULL,
  fixed_at TEXT,
  fixed_by_id TEXT,
  fixed_by_name TEXT,
  fix_note TEXT
);
CREATE INDEX idx_vehicle_defects_vehicle ON vehicle_defects(vehicle_id, reported_at);
