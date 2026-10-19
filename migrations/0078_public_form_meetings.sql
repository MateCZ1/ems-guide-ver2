-- A public form can offer a personal meeting: whoever handles a response
-- proposes up to 3 times, the sender picks one (on /stav or via the bot's DM)
-- and the meeting lands in the handler's calendar (an event only they see).
ALTER TABLE public_forms ADD COLUMN meeting_slots INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public_form_responses ADD COLUMN meeting_slots TEXT;      -- JSON ["YYYY-MM-DDTHH:MM", ...] (Prague time)
ALTER TABLE public_form_responses ADD COLUMN meeting_place TEXT;
ALTER TABLE public_form_responses ADD COLUMN meeting_by_id TEXT;      -- who proposed them (gets the calendar event)
ALTER TABLE public_form_responses ADD COLUMN meeting_by_name TEXT;
ALTER TABLE public_form_responses ADD COLUMN meeting_status TEXT;     -- proposed | confirmed | declined
ALTER TABLE public_form_responses ADD COLUMN meeting_at TEXT;         -- the chosen slot
ALTER TABLE public_form_responses ADD COLUMN meeting_note TEXT;       -- "none of them suits me" note
ALTER TABLE public_form_responses ADD COLUMN meeting_event_id TEXT;
