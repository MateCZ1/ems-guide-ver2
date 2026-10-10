-- A department's own logo (Chief uploads it in "Upravit přehled"); shown in
-- the department menu and header instead of the initials. Bytes live in R2.
ALTER TABLE roster_departments ADD COLUMN logo_key TEXT;
ALTER TABLE roster_departments ADD COLUMN logo_updated_at TEXT;
