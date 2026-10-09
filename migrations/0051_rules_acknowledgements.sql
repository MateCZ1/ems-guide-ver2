-- Interní předpisy: a published version everyone has to confirm before
-- using the site, and who confirmed which version.
CREATE TABLE rules_revisions (
  id TEXT PRIMARY KEY,
  summary TEXT NOT NULL,
  published_at TEXT NOT NULL,
  published_by_id TEXT,
  published_by_name TEXT
);
CREATE INDEX idx_rules_revisions_published ON rules_revisions(published_at);

CREATE TABLE rules_acks (
  revision_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  acked_at TEXT NOT NULL,
  PRIMARY KEY (revision_id, discord_id)
);
