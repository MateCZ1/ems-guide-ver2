-- Vyúčtování pro vládu: vedení jednou za období (1–2 týdny) vykáže vládě
-- materiál z ošetření složek a schválené náklady (vozidla, licence…).
-- Položky zůstávají ve svých tabulkách (settlement_id + stav 'claimed');
-- každá vydaná verze si drží snímek položek, aby se odkaz po vydání neměnil.
--   draft → sent → (returned → sent v2 …) → paid   (nebo cancelled)
CREATE TABLE gov_settlements (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,         -- SAMS-VY-YYYY-NNN
  public_token TEXT NOT NULL UNIQUE,   -- /vyuctovani/<token>
  period_from TEXT NOT NULL,
  period_to TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 0,  -- poslední vydaná verze (0 = koncept)
  responsible TEXT NOT NULL DEFAULT '[]', -- JSON [{ name, onlineId }] — kdo za vládu potvrzuje
  note TEXT,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  paid_name TEXT,
  paid_online_id TEXT,
  paid_online_name TEXT,
  income_expense_id TEXT,              -- příjem ve Financích
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_gov_settlements_period ON gov_settlements (period_to);

CREATE TABLE gov_settlement_versions (
  id TEXT PRIMARY KEY,
  settlement_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  issued_at TEXT NOT NULL,
  issued_by_id TEXT,
  issued_by_name TEXT,
  issued_by_role TEXT,
  total INTEGER NOT NULL,
  snapshot TEXT NOT NULL,              -- JSON { costs: [...], treatments: [...] }
  returned_at TEXT,
  returned_name TEXT,
  returned_online_id TEXT,
  return_note TEXT,
  UNIQUE (settlement_id, version)
);

-- „e-maily“ od účetního systému (DM bota) a jestli došly
CREATE TABLE gov_settlement_mails (
  id TEXT PRIMARY KEY,
  settlement_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  kind TEXT NOT NULL,                  -- issued | corrected | reminder | paid
  recipient_id TEXT NOT NULL,
  recipient_name TEXT,
  ok INTEGER NOT NULL,
  error TEXT,
  sent_at TEXT NOT NULL
);
CREATE INDEX idx_gov_settlement_mails ON gov_settlement_mails (settlement_id, sent_at);
CREATE INDEX idx_staff_expenses_settlement ON staff_expenses (settlement_id);
CREATE INDEX idx_agency_treatments_settlement ON agency_treatments (settlement_id);
