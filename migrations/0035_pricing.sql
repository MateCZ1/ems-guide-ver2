-- Ceník ošetření a úkonů: sections (e.g. Zlomeniny, Střelné rány) with items
-- at a fixed price in whole dollars. Edited by admins, read by everyone
-- (the invoice calculator).
CREATE TABLE price_sections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE price_items (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_price_items_section ON price_items(section_id, sort_order);
