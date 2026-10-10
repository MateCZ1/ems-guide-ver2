-- AI text check ("✓ Zkontrolovat text"): checks per person per day, so the
-- free Workers AI allocation is never used up by one person.
CREATE TABLE ai_usage (
  day TEXT NOT NULL,          -- Prague date
  discord_id TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, discord_id)
);
