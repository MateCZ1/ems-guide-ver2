-- Anonymous messages to leadership: no author id or name is stored. The
-- author finds their thread by author_key = HMAC(server secret, discord id),
-- which can't be turned back into a person from the database.
ALTER TABLE leadership_threads ADD COLUMN anonymous INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leadership_threads ADD COLUMN author_key TEXT;
CREATE INDEX idx_leadership_threads_key ON leadership_threads(author_key);
