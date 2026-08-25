CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  topic_title TEXT,
  note TEXT NOT NULL DEFAULT '',
  reporter_id TEXT,
  reporter_name TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  assigned_to_id TEXT,
  assigned_to_name TEXT,
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_reporter_id ON reports(reporter_id);
CREATE INDEX idx_reports_created_at ON reports(created_at);
