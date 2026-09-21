CREATE TABLE content_overrides (
  topic_id TEXT NOT NULL,
  target TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_by_id TEXT NOT NULL,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (topic_id, target)
);

CREATE TABLE content_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id TEXT NOT NULL,
  target TEXT NOT NULL,
  action TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  updated_by_id TEXT NOT NULL,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_content_history_target ON content_history(topic_id, target, id DESC);
