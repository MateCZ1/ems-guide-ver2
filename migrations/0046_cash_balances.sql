-- Stav kasy EMS: an admin records the cash balance every Sunday; the weekly
-- report compares Sundays and the expenses recorded in between.
CREATE TABLE cash_balances (
  sunday TEXT PRIMARY KEY,          -- YYYY-MM-DD, always a Sunday
  amount INTEGER NOT NULL,          -- whole dollars
  note TEXT,
  recorded_by_id TEXT NOT NULL,
  recorded_by_name TEXT,
  recorded_at TEXT NOT NULL,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);
