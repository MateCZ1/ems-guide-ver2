-- Kontrola zápisů: leadership can take a record out of the bonus calculation
-- without deleting it (bonus_excluded = 1, with who/when/why).
-- A medical report can name the call it continued from (call_report_id).
ALTER TABLE medical_records ADD COLUMN bonus_excluded INTEGER NOT NULL DEFAULT 0;
ALTER TABLE medical_records ADD COLUMN bonus_note TEXT;
ALTER TABLE medical_records ADD COLUMN call_report_id TEXT;
ALTER TABLE call_reports ADD COLUMN bonus_excluded INTEGER NOT NULL DEFAULT 0;
ALTER TABLE call_reports ADD COLUMN bonus_note TEXT;
CREATE INDEX idx_medical_records_call ON medical_records(call_report_id);
