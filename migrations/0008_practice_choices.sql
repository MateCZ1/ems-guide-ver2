CREATE TABLE practice_choices (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  question TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  similar_wrong TEXT NOT NULL,
  other_topic_wrong TEXT NOT NULL,
  joke_wrong TEXT NOT NULL
);

CREATE INDEX idx_practice_choices_topic_id ON practice_choices(topic_id);
