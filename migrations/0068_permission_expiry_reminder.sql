-- Reminder 7 days before a department permission expires (sent once per grant;
-- granting it again clears the mark).
ALTER TABLE department_permission_grants ADD COLUMN reminded_at TEXT;
