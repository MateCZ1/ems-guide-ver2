-- Oznámení now live in everyone's notification bell instead of a home-page
-- banner. One shared announcement row; this only remembers who has read it,
-- so people who log in later still get it.
CREATE TABLE announcement_reads (
  announcement_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  read_at TEXT NOT NULL,
  PRIMARY KEY (announcement_id, discord_id)
);
