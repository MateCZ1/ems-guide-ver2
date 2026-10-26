-- A cost category can be "only recorded" (e.g. car repairs at a contracted workshop:
-- nobody pays on the spot, the record only lets the government check the workshop's
-- invoice) — such costs are listed in the government settlement but not charged.
-- And a repair can name the workshop (a list leadership keeps on the web).
ALTER TABLE staff_expenses ADD COLUMN billable INTEGER NOT NULL DEFAULT 1;
ALTER TABLE staff_expenses ADD COLUMN workshop TEXT;
