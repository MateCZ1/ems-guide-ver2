CREATE TABLE uniforms (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  variant TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by_id TEXT,
  updated_by_name TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE uniform_ranks (
  uniform_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (uniform_id, tag)
);

CREATE INDEX idx_uniform_ranks_tag ON uniform_ranks(tag);

CREATE TABLE uniform_images (
  id TEXT PRIMARY KEY,
  uniform_id TEXT NOT NULL,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  uploaded_by_id TEXT,
  uploaded_by_name TEXT,
  uploaded_at TEXT NOT NULL
);

CREATE INDEX idx_uniform_images_uniform ON uniform_images(uniform_id);
