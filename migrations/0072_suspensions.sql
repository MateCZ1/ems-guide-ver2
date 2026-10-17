-- Suspendace: an admin locks a member out of the web for a while (or until
-- lifted). One row per suspension; the active one is lifted_at IS NULL and
-- ends_at in the future (or NULL = until lifted).
CREATE TABLE suspensions (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  reason TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  lifted_at TEXT,
  lifted_by_id TEXT,
  lifted_by_name TEXT,
  lift_note TEXT,
  discipline_id TEXT,
  appeal_thread_id TEXT,
  role_applied INTEGER NOT NULL DEFAULT 0,
  ended_at TEXT
);
CREATE INDEX idx_suspensions_member ON suspensions(discord_id, lifted_at);
CREATE INDEX idx_suspensions_open ON suspensions(ended_at, ends_at);

-- A suspension also leaves a "Suspendace" record in the disciplinary records.
-- SQLite can't change a CHECK constraint in place, so the table is rebuilt
-- with every row kept (same as 0030).
CREATE TABLE discipline_records_new (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('note', 'reprimand', 'warning', 'commendation', 'suspension')),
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
