-- Every request from the public website has a request ID (code) the sender
-- uses to look up its status on /stav; notifications are opt-in (the sender
-- joins the notification server, nobody is added automatically).
ALTER TABLE public_form_responses ADD COLUMN code TEXT;
UPDATE public_form_responses SET code = substr(upper(hex(randomblob(2))), 1, 4) || '-' || substr(upper(hex(randomblob(2))), 1, 4) WHERE code IS NULL;
CREATE UNIQUE INDEX idx_public_form_responses_code ON public_form_responses(code);

ALTER TABLE public_messages ADD COLUMN code TEXT;
ALTER TABLE public_messages ADD COLUMN reply TEXT;
ALTER TABLE public_messages ADD COLUMN discord_id TEXT;   -- set when the sender signed in with their online ID
ALTER TABLE public_messages ADD COLUMN dm_status TEXT;
UPDATE public_messages SET code = substr(upper(hex(randomblob(2))), 1, 4) || '-' || substr(upper(hex(randomblob(2))), 1, 4) WHERE code IS NULL;
CREATE UNIQUE INDEX idx_public_messages_code ON public_messages(code);

ALTER TABLE public_complaints ADD COLUMN discord_id TEXT;
ALTER TABLE public_complaints ADD COLUMN dm_status TEXT;

-- the recruitment-server auto-join is gone
DELETE FROM public_settings WHERE key = 'recruit_guild_id';
