-- Optional deputies of a department's Chief: the Chief picks members and
-- what each may do (rights JSON array, e.g. ["messages","forms"]).
CREATE TABLE department_deputies (
  department_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  rights TEXT NOT NULL DEFAULT '[]',
  appointed_at TEXT NOT NULL,
  appointed_by_name TEXT,
  PRIMARY KEY (department_id, discord_id)
);
CREATE INDEX idx_department_deputies_member ON department_deputies(discord_id);
