-- Výdaje nemocnice → Finance nemocnice: the ledger now holds income too.
ALTER TABLE expenses ADD COLUMN direction TEXT NOT NULL DEFAULT 'out'; -- in | out
CREATE INDEX idx_expenses_direction ON expenses(direction, spent_on);
