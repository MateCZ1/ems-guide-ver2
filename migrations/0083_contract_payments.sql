-- Potvrzení o převzetí hotovosti ke smlouvě (platba za smlouvu, pojistné…).
CREATE TABLE contract_payments (
  id TEXT PRIMARY KEY,
  contract_id TEXT NOT NULL,
  seq INTEGER NOT NULL,                 -- pořadí u smlouvy → číslo potvrzení <smlouva>/P<seq>
  amount INTEGER NOT NULL,              -- celé dolary
  received_on TEXT NOT NULL,            -- YYYY-MM-DD
  purpose TEXT NOT NULL,                -- „pojistné za listopad 2026“
  payer_name TEXT NOT NULL,             -- kdo hotovost předal
  received_by_id TEXT,
  received_by_name TEXT NOT NULL,
  received_by_role TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (contract_id, seq)
);
CREATE INDEX idx_contract_payments_contract ON contract_payments (contract_id, seq);
