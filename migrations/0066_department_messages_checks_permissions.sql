-- Departments: messages to the Chief (a leadership thread tied to a
-- department), activity checks a Chief calls for their department, and
-- permissions ("oprávnění") a Chief defines and grants to members.
ALTER TABLE leadership_threads ADD COLUMN department_id TEXT;
CREATE INDEX idx_leadership_threads_department ON leadership_threads(department_id, updated_at);
ALTER TABLE activity_checks ADD COLUMN department_id TEXT;
CREATE INDEX idx_activity_checks_department ON activity_checks(department_id, deadline);

CREATE TABLE department_permissions (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  valid_days INTEGER,                 -- NULL = does not expire
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by_name TEXT
);
CREATE INDEX idx_department_permissions_dept ON department_permissions(department_id, sort_order);

CREATE TABLE department_permission_grants (
  permission_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  granted_at TEXT NOT NULL,
  granted_by_name TEXT,
  expires_at TEXT,
  note TEXT,
  PRIMARY KEY (permission_id, discord_id)
);
CREATE INDEX idx_department_permission_grants_member ON department_permission_grants(discord_id);
