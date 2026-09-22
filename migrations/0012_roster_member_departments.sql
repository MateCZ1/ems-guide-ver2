CREATE TABLE roster_member_departments (
  discord_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  is_chief INTEGER NOT NULL DEFAULT 0,
  assigned_at TEXT NOT NULL,
  PRIMARY KEY (discord_id, department_id)
);

CREATE INDEX idx_roster_member_departments_dept ON roster_member_departments(department_id);

INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at)
SELECT discord_id, department_id, is_chief, updated_at FROM roster_members WHERE department_id IS NOT NULL;

ALTER TABLE roster_members DROP COLUMN department_id;
ALTER TABLE roster_members DROP COLUMN is_chief;
