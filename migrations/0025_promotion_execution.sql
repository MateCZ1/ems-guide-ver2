-- An approved promotion is only carried out once an admin confirms it: that
-- updates the roster (tag + first free number) and the Discord nickname prefix.
ALTER TABLE promotion_requests ADD COLUMN executed_at TEXT;
ALTER TABLE promotion_requests ADD COLUMN executed_by_id TEXT;
ALTER TABLE promotion_requests ADD COLUMN executed_by_name TEXT;
ALTER TABLE promotion_requests ADD COLUMN executed_callsign TEXT;
