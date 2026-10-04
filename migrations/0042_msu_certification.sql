-- MSU (Medical Support Unit): permission to drive the QRV/SUV vehicles. Earned
-- by a timed track run without crashing; members ask for the exam, admins
-- record the runs, a pass grants the certificate (and the Discord role).
CREATE TABLE msu_requests (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, done, cancelled
  created_at TEXT NOT NULL,
  closed_at TEXT,
  closed_by_name TEXT
);
CREATE INDEX idx_msu_requests_status ON msu_requests(status, created_at);

CREATE TABLE msu_attempts (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  time_ms INTEGER NOT NULL,
  crashed INTEGER NOT NULL DEFAULT 0,
  limit_ms INTEGER,
  passed INTEGER NOT NULL DEFAULT 0,
  manual INTEGER NOT NULL DEFAULT 0,      -- result set by hand instead of the limit
  note TEXT,
  recorded_by_name TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_msu_attempts_member ON msu_attempts(discord_id, created_at);

CREATE TABLE msu_certs (
  discord_id TEXT PRIMARY KEY,
  certified_at TEXT NOT NULL,
  attempt_id TEXT,
  granted_by_name TEXT,
  revoked_at TEXT,
  revoked_by_name TEXT,
  revoke_reason TEXT
);
