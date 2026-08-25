CREATE TABLE question_bank_items (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT ''
);

CREATE INDEX idx_question_bank_items_topic_id ON question_bank_items(topic_id);

CREATE TABLE scenarios (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  realm TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  start_node TEXT NOT NULL,
  nodes TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_scenarios_realm ON scenarios(realm);
