ALTER TABLE roster_members ADD COLUMN discord_username TEXT NOT NULL DEFAULT '';

ALTER TABLE roster_members DROP COLUMN ic_number;
ALTER TABLE roster_members DROP COLUMN email;
