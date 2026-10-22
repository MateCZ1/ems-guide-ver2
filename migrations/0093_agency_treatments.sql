-- Ošetření složek (PD, GOV…): složka neplatí nic, vláda proplácí materiál
-- = procento z ceny (výchozí 50 %, mění super admin). Zápis z kalkulačky v
-- Ceníku (vlna 4) nebo přes Discord (vlna 5); do vyúčtování pro vládu (vlna 6).
CREATE TABLE agency_treatments (
  id TEXT PRIMARY KEY,
  agency_key TEXT NOT NULL,
  agency_label TEXT NOT NULL,      -- snapshot
  patient_name TEXT NOT NULL,
  patient_badge TEXT,
  items TEXT NOT NULL,             -- JSON [{ name, price, qty }] (snapshot z ceníku)
  total INTEGER NOT NULL,          -- plná cena ošetření
  percent INTEGER NOT NULL,        -- procento materiálu v době zápisu
  material INTEGER NOT NULL,       -- k proplacení vládou
  treated_by_id TEXT NOT NULL,
  treated_by_name TEXT,
  treated_on TEXT NOT NULL,        -- YYYY-MM-DD
  note TEXT,
  source TEXT NOT NULL DEFAULT 'web',   -- web | discord
  status TEXT NOT NULL DEFAULT 'recorded', -- recorded | claimed | reimbursed
  settlement_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_agency_treatments_status ON agency_treatments (status, treated_on);
CREATE INDEX idx_agency_treatments_by ON agency_treatments (treated_by_id, created_at);
