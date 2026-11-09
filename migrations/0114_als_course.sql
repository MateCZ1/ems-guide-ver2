-- Kurz ALS (pokročilá péče v terénu): obsah je v kódu (als-content/), tady jen
-- kdo co dokončil a výsledky závěrečného testu. Přístup: bot_config 'als_access'.
CREATE TABLE als_progress (
  discord_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (discord_id, lesson_id)
);
CREATE TABLE als_exam_attempts (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_als_exam_member ON als_exam_attempts(discord_id, created_at);
