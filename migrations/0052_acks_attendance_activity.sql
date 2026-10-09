-- 1) Announcements that every addressee has to confirm ("Beru na vědomí").
ALTER TABLE announcements ADD COLUMN requires_ack INTEGER NOT NULL DEFAULT 0;
ALTER TABLE announcements ADD COLUMN closed_at TEXT;
CREATE TABLE announcement_acks (
  announcement_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  acked_at TEXT NOT NULL,
  PRIMARY KEY (announcement_id, discord_id)
);

-- 2) Mandatory events: excuses in advance and attendance taken afterwards.
ALTER TABLE calendar_events ADD COLUMN mandatory INTEGER NOT NULL DEFAULT 0;
ALTER TABLE calendar_events ADD COLUMN attendance_taken_at TEXT;
CREATE TABLE calendar_excuses (
  event_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  reason TEXT NOT NULL,
  late INTEGER NOT NULL DEFAULT 0,  -- not sent by the day before the event
  created_at TEXT NOT NULL,
  PRIMARY KEY (event_id, discord_id)
);
CREATE TABLE calendar_attendance (
  event_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  status TEXT NOT NULL,             -- present | excused | absent
  note TEXT,
  recorded_by_name TEXT,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (event_id, discord_id)
);
CREATE INDEX idx_calendar_attendance_member ON calendar_attendance(discord_id, status);

-- 3) Activity checks: an admin calls one, every active member clicks "Jsem aktivní".
CREATE TABLE activity_checks (
  id TEXT PRIMARY KEY,
  message TEXT,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  deadline TEXT NOT NULL,
  reminded_at TEXT
);
CREATE TABLE activity_check_acks (
  check_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  acked_at TEXT NOT NULL,
  PRIMARY KEY (check_id, discord_id)
);
CREATE TABLE activity_check_resolutions (
  check_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  resolution TEXT NOT NULL,         -- resolved | discipline | offboarded
  resolved_by_name TEXT,
  resolved_at TEXT NOT NULL,
  PRIMARY KEY (check_id, discord_id)
);
