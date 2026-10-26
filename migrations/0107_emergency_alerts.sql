-- Hromadné neštěstí: an alert any employee raises from the intranet; everyone is
-- pinged (bell, Discord channel, DMs) with a "Jdu do služby" button.
CREATE TABLE emergency_alerts (
  id TEXT PRIMARY KEY,
  created_by_id TEXT NOT NULL,
  created_by_name TEXT,
  place TEXT NOT NULL,
  injured INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  ended_at TEXT,
  ended_by_name TEXT,
  false_alarm INTEGER NOT NULL DEFAULT 0,
  channel_id TEXT,
  message_id TEXT,
  responders TEXT NOT NULL DEFAULT '[]'   -- JSON [{ id, name, at }]
);
CREATE INDEX idx_emergency_alerts_created ON emergency_alerts(created_at);
