-- Potvrzení o převzetí hotovosti: podpis toho, kdo hotovost předal (po ověření online ID).
ALTER TABLE contract_payments ADD COLUMN payer_signed_at TEXT;
ALTER TABLE contract_payments ADD COLUMN payer_signed_name TEXT;
ALTER TABLE contract_payments ADD COLUMN payer_online_id TEXT;
ALTER TABLE contract_payments ADD COLUMN payer_online_name TEXT;
