-- Academic titles shown next to people on the public website (super admin only).
-- A table of its own, so a roster resync from Discord never wipes them.
CREATE TABLE person_titles (
  discord_id TEXT PRIMARY KEY,
  title_before TEXT NOT NULL DEFAULT '',
  title_after TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
