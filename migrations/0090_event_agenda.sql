-- Agenda u události v Kalendáři (porada): body k projednání / na vědomí.
-- Vidí a upravuje ji jen vedení a ten, kdo událost založil.
ALTER TABLE calendar_events ADD COLUMN agenda INTEGER NOT NULL DEFAULT 0;
CREATE TABLE event_agenda_items (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'discuss',   -- discuss (k projednání) | info (na vědomí)
  title TEXT NOT NULL,
  description TEXT,
  author_id TEXT,
  author_name TEXT,
  done INTEGER NOT NULL DEFAULT 0,        -- probráno
  outcome TEXT,                           -- výsledek / co se dohodlo
  done_by_name TEXT,
  moved_from_title TEXT,                  -- přesunuto z jiné porady (název)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_event_agenda_event ON event_agenda_items (event_id, position);
