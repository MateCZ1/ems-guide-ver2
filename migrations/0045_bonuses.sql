-- Prémie: who was awarded what and why. Ticking "vyplaceno" writes a matching
-- row into expenses (category bonus) and keeps its id here.
CREATE TABLE bonuses (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  awarded_on TEXT NOT NULL,        -- YYYY-MM-DD (Prague)
  created_by_id TEXT NOT NULL,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  paid_on TEXT,
  paid_by_name TEXT,
  expense_id TEXT
);
CREATE INDEX idx_bonuses_awarded ON bonuses(awarded_on);
CREATE INDEX idx_bonuses_member ON bonuses(discord_id);
CREATE INDEX idx_bonuses_expense ON bonuses(expense_id);
