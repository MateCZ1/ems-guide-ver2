-- Rozpracované zápisy přes Discord (průvodce ošetřením složky / nákladem):
-- stav mezi kliknutími. Staré (nedokončené) se po dni mažou.
CREATE TABLE bot_drafts (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  kind TEXT NOT NULL,        -- treat | cost
  data TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX idx_bot_drafts_created ON bot_drafts (created_at);
