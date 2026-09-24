-- Optional role to ping when an event is posted into a channel ('' = none).
ALTER TABLE bot_settings ADD COLUMN mention_role TEXT NOT NULL DEFAULT '';
