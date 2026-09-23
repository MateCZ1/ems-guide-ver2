CREATE TABLE promotion_requests (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  applicant_name TEXT,
  current_position TEXT NOT NULL,
  desired_position TEXT NOT NULL,
  message TEXT,
  tenure_since TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  decided_at TEXT,
  decided_by_id TEXT,
  decided_by_name TEXT
);
CREATE INDEX idx_promotion_requests_status ON promotion_requests(status);
CREATE INDEX idx_promotion_requests_discord ON promotion_requests(discord_id);
