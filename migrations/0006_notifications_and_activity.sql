CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_notifications_discord_id ON notifications(discord_id, created_at DESC);

CREATE TABLE read_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  discord_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  read_at TEXT NOT NULL
);

CREATE INDEX idx_read_events_discord_id ON read_events(discord_id, read_at DESC);
