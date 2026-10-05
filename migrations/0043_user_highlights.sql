-- Zvýrazňovač v materiálech: passages a reader marked in a topic, private to them.
CREATE TABLE user_highlights (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  block_index INTEGER NOT NULL,
  text TEXT NOT NULL,
  occurrence INTEGER NOT NULL DEFAULT 0, -- which match of `text` inside the block
  created_at TEXT NOT NULL
);
CREATE INDEX idx_user_highlights_topic ON user_highlights(discord_id, topic_id);
