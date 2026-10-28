-- A period's bonuses can also go to the government settlement: the run remembers
-- the hospital cost ("Prémie zaměstnancům") it put among the costs to claim.
ALTER TABLE duty_bonus_runs ADD COLUMN gov_expense_id TEXT;
