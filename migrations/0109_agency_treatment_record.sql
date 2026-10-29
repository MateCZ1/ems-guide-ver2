-- A treatment of an agency member can come from the price written in a call report or
-- a medical report ("Zaznamenat cenu" → member of EMS / SASP / GOV …): the record it
-- belongs to, so editing or cancelling the record updates or removes it.
ALTER TABLE agency_treatments ADD COLUMN record_id TEXT;
CREATE INDEX idx_agency_treatments_record ON agency_treatments(record_id);
