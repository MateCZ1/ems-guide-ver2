-- A department on the public website: a short summary (the card on Oddělení)
-- and a long description (its own page, written in the rich text editor).
-- The Chief edits both from the department in the intranet. The old single
-- description is dropped (the user asked to start over).
ALTER TABLE public_departments ADD COLUMN summary TEXT;
UPDATE public_departments SET description = NULL;
