-- Prémie → Vykázat vládě: the part of a period's bonuses earned by service alone (hours),
-- so the bonuses for written records (medical reports, calls, department records) can be
-- left out of the claim. NULL on runs created before this; computed again when needed.
ALTER TABLE duty_bonus_runs ADD COLUMN duty_total INTEGER;
