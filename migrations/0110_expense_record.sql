-- A price written in a call report / medical report for an ordinary citizen becomes a Finance
-- income row ("Ošetření občanů"); the record it belongs to keeps the two in step.
ALTER TABLE expenses ADD COLUMN record_id TEXT;
CREATE INDEX idx_expenses_record ON expenses(record_id);
