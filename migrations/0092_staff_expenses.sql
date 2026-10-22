-- Náklady zaměstnanců: opravy aut mimo smluvní dílnu a tankování (zapisuje
-- každý zaměstnanec, platí ze svého), letecké průkazy a jiné (zapisuje vedení).
-- Stav: pending → approved (nebo rejected) → claimed (ve vyúčtování pro vládu)
-- → reimbursed (vláda proplatila) → paid (vyplaceno zaměstnanci, zapsáno do Financí).
-- Náklad placený nemocnicí (discord_id NULL) se do Financí zapíše hned a končí ve stavu reimbursed.
CREATE TABLE staff_expenses (
  id TEXT PRIMARY KEY,
  discord_id TEXT,                 -- kdo zaplatil (NULL = nemocnice z kasy)
  member_name TEXT,
  kind TEXT NOT NULL,              -- repair | fuel | license | other
  vehicle_id TEXT,
  vehicle_label TEXT,              -- snapshot, např. „MED-4 (Ambulance)“
  amount INTEGER NOT NULL,         -- celé dolary
  spent_on TEXT NOT NULL,          -- YYYY-MM-DD
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  reviewed_by_name TEXT,
  reviewed_at TEXT,
  reject_note TEXT,
  settlement_id TEXT,              -- vyúčtování pro vládu (vlna 6)
  reimbursed_at TEXT,
  paid_at TEXT,
  paid_by_name TEXT,
  expense_id TEXT,                 -- řádek ve Financích (výplata zaměstnanci / platba z kasy)
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_staff_expenses_member ON staff_expenses (discord_id, status);
CREATE INDEX idx_staff_expenses_status ON staff_expenses (status, spent_on);
