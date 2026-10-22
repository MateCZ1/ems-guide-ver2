-- Přihlášky do EMS: vedení navrhne až 3 termíny pohovoru (jako u formulářů
-- oddělení), uchazeč jeden vybere (zpráva od bota nebo stránka Stav žádosti)
-- a pohovor se zapíše do kalendáře tomu, kdo termíny navrhl.
ALTER TABLE public_applications ADD COLUMN interview_slots TEXT;      -- JSON ["YYYY-MM-DDTHH:MM", …] (Praha)
ALTER TABLE public_applications ADD COLUMN interview_by_id TEXT;
ALTER TABLE public_applications ADD COLUMN interview_by_name TEXT;
ALTER TABLE public_applications ADD COLUMN interview_event_id TEXT;
