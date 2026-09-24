-- Omluvenky (leave of absence). Valid right away — an admin only marks that
-- they've seen/accepted it. Dates are Prague calendar days (YYYY-MM-DD).
CREATE TABLE leave_notices (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL,
  cancelled_at TEXT,
  acknowledged_at TEXT,
  acknowledged_by_id TEXT,
  acknowledged_by_name TEXT,
  ending_reminded_at TEXT
);
CREATE INDEX idx_leave_notices_member ON leave_notices(discord_id, ends_on);
CREATE INDEX idx_leave_notices_ends ON leave_notices(ends_on);

-- Disciplinární záznamy: admin-only, never shown to the member. They stay
-- valid until an admin revokes them by hand.
CREATE TABLE discipline_records (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('note', 'reprimand', 'warning')),
  reason TEXT NOT NULL,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  revoked_at TEXT,
  revoked_by_id TEXT,
  revoked_by_name TEXT
);
CREATE INDEX idx_discipline_records_member ON discipline_records(discord_id);

-- Kalendář akcí. department_id NULL = hospital-wide event.
CREATE TABLE calendar_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  department_id TEXT,
  capacity INTEGER,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  reminded_at TEXT
);
CREATE INDEX idx_calendar_events_start ON calendar_events(starts_at);

CREATE TABLE calendar_signups (
  event_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (event_id, discord_id)
);

-- What the Discord bot sends and where: target is 'dm' or a channel id.
CREATE TABLE bot_settings (
  event_key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1,
  target TEXT NOT NULL DEFAULT 'dm',
  updated_at TEXT,
  updated_by_name TEXT
);

-- Promotion votes now run for at most 4 days; already open ones get 4 days from now.
ALTER TABLE promotion_requests ADD COLUMN deadline_at TEXT;
ALTER TABLE promotion_requests ADD COLUMN reminder_stage INTEGER NOT NULL DEFAULT 0;
UPDATE promotion_requests SET deadline_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+4 days') WHERE status = 'pending';
