-- Zpráva vedení: a member writes to leadership, admins answer. Only the
-- author and admins ever see a conversation.
CREATE TABLE leadership_threads (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  author_name TEXT,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', -- open = waits for leadership, answered, closed
  author_unread INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_leadership_threads_author ON leadership_threads(author_id, updated_at);
CREATE INDEX idx_leadership_threads_status ON leadership_threads(status, updated_at);

CREATE TABLE leadership_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT,
  from_leadership INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_leadership_messages_thread ON leadership_messages(thread_id, created_at);
