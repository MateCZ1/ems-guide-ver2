-- Výdaje nemocnice: bonuses, reimbursed pilot licences, invoices… recorded by
-- admins (the in-game salary isn't here). Recipients are roster members or
-- "other payees" (e.g. the mechanic) kept in their own small list.
CREATE TABLE expense_payees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  label TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY,
  spent_on TEXT NOT NULL,          -- YYYY-MM-DD (Prague)
  amount INTEGER NOT NULL,         -- whole dollars
  category TEXT NOT NULL,          -- bonus, license, invoice, other
  recipient_kind TEXT NOT NULL,    -- member, payee, none
  recipient_id TEXT,
  recipient_name TEXT,
  note TEXT,
  created_by_id TEXT NOT NULL,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_expenses_spent_on ON expenses(spent_on);
