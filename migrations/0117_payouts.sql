-- Výplaty zaměstnancům: jedna výplata = prémie + proplacené náklady jednoho
-- člověka najednou. Položky zůstávají ve svých tabulkách (bonuses, staff_expenses),
-- tady je jen historie a vazba na řádky ve Financích (kvůli vrácení výplaty).
CREATE TABLE payouts (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  bonus_total INTEGER NOT NULL DEFAULT 0,
  cost_total INTEGER NOT NULL DEFAULT 0,
  bonus_ids TEXT NOT NULL DEFAULT '[]',     -- JSON
  cost_ids TEXT NOT NULL DEFAULT '[]',      -- JSON
  expense_ids TEXT NOT NULL DEFAULT '[]',   -- JSON, řádky ve Financích
  paid_on TEXT NOT NULL,                    -- YYYY-MM-DD (Praha)
  paid_by_id TEXT,
  paid_by_name TEXT,
  created_at TEXT NOT NULL,
  dm_ok INTEGER,                            -- zpráva zaměstnanci na Discord: 1 doručena, 0 ne
  reverted_at TEXT,
  reverted_by_name TEXT
);
CREATE INDEX idx_payouts_created ON payouts (created_at);
CREATE INDEX idx_payouts_member ON payouts (discord_id, created_at);
