CREATE TABLE tests (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  user_name TEXT,
  assigned_by_id TEXT,
  assigned_by_name TEXT,
  source_topics TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'in_progress',
  assigned_at TEXT NOT NULL,
  submitted_at TEXT,
  grade TEXT,
  graded_at TEXT,
  graded_by_id TEXT,
  graded_by_name TEXT
);

CREATE INDEX idx_tests_discord_id ON tests(discord_id);
CREATE INDEX idx_tests_discord_status ON tests(discord_id, status);
CREATE INDEX idx_tests_assigned_at ON tests(assigned_at);

CREATE TABLE test_questions (
  id TEXT PRIMARY KEY,
  test_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'question',
  text TEXT,
  answer TEXT,
  topic_id TEXT,
  scenario_id TEXT,
  scenario_title TEXT,
  submitted_answer TEXT,
  submitted_outcome TEXT,
  submitted_path TEXT,
  marked_correct INTEGER
);

CREATE INDEX idx_test_questions_test_id ON test_questions(test_id);
CREATE INDEX idx_test_questions_topic_id ON test_questions(topic_id);
