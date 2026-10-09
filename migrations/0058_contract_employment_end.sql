-- Ending an employment relationship (Smlouvy → pracovní smlouva → Ukončit
-- pracovní poměr). The contract's valid_to becomes the last day; the old
-- valid_to is kept so a super admin can undo a mistaken entry.
ALTER TABLE contracts ADD COLUMN end_kind TEXT;            -- vypoved | dohoda | zkusebni | propusteni | rejstrik
ALTER TABLE contracts ADD COLUMN end_reason TEXT;
ALTER TABLE contracts ADD COLUMN ended_by_name TEXT;
ALTER TABLE contracts ADD COLUMN end_recorded_at TEXT;
ALTER TABLE contracts ADD COLUMN end_prev_valid_to TEXT;
