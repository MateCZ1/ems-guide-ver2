-- Own question sections (Administrace → Otázky do testů → Nová sekce otázek):
-- question topics that are not a chapter of the materials. The id has the
-- same "<categoryKey>/<slug>" shape as material topics, so tests, stats,
-- realm access and badges treat them like any other topic of that chapter.
CREATE TABLE question_sections (
  id TEXT PRIMARY KEY,
  category_key TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by_name TEXT,
  updated_at TEXT
);
