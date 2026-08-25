CREATE TABLE activity_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_name TEXT,
  action TEXT NOT NULL,
  target_label TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_activity_log_created_at ON activity_log(created_at);
