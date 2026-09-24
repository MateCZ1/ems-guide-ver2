-- Discord notifications can go to a different server than the one that grants
-- web access. bot_config holds 'notify_guild_id' and 'pingable_roles' (JSON
-- array of role ids; missing = every role may be pinged).
CREATE TABLE bot_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT,
  updated_by_name TEXT
);

-- The department's role on the notification server, e.g. Cardiology → @Cardiology.
ALTER TABLE roster_departments ADD COLUMN discord_role_id TEXT;
