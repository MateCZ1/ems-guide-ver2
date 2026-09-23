CREATE TABLE department_postings (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_department_postings_created ON department_postings(created_at);

CREATE TABLE department_accreditation_requests (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  applicant_name TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  decided_at TEXT,
  decided_by_id TEXT,
  decided_by_name TEXT
);
CREATE INDEX idx_department_accred_status ON department_accreditation_requests(status);
CREATE INDEX idx_department_accred_discord ON department_accreditation_requests(discord_id, department_id);
