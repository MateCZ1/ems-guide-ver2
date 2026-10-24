-- Návrhy na pochvalu: a department's Chief (or a deputy with the "people" right) proposes
-- a member of that department for a commendation; leadership approves it in Ke schválení,
-- which writes the commendation into the member's discipline records.
CREATE TABLE commendation_requests (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  department_name TEXT,
  discord_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  proposed_by_id TEXT NOT NULL,
  proposed_by_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | rejected
  created_at TEXT NOT NULL,
  decided_at TEXT,
  decided_by_name TEXT,
  decision_note TEXT,
  discipline_id TEXT
);
CREATE INDEX idx_commendation_requests_dept ON commendation_requests(department_id, created_at);
CREATE INDEX idx_commendation_requests_status ON commendation_requests(status);
