-- Who an announcement is for on the web (JSON: {tags, departments, chiefs,
-- people}); NULL = everyone. Derived from the roles/people picked to ping.
ALTER TABLE announcements ADD COLUMN audience TEXT;
ALTER TABLE announcements ADD COLUMN audience_label TEXT;

-- The department Chief's role on the notification server (Discord), so a
-- "Chief of X" ping also limits who sees an announcement on the web.
ALTER TABLE roster_departments ADD COLUMN discord_chief_role_id TEXT;
