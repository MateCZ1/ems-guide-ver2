-- A department form can also be filled on the public hospital website (after a
-- Discord login): e.g. Psychology's requests for psychotests.
ALTER TABLE department_forms ADD COLUMN public INTEGER NOT NULL DEFAULT 0;
ALTER TABLE department_forms ADD COLUMN public_intro TEXT;
-- 'public' = sent from the public website; author_contact = the Discord username
ALTER TABLE department_form_entries ADD COLUMN source TEXT;
ALTER TABLE department_form_entries ADD COLUMN author_contact TEXT;
