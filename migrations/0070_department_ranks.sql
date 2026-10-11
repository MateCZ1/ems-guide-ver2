-- Department ranks ("Hodnosti"): optional labels a Chief hands out inside a
-- department. They give no rights; they only narrow who sees sections, forms,
-- announcements and rule chapters limited to some ranks (visible_ranks: JSON
-- array of rank ids, NULL = everyone).
ALTER TABLE roster_departments ADD COLUMN ranks_enabled INTEGER NOT NULL DEFAULT 0;

CREATE TABLE department_ranks (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  name TEXT NOT NULL,
  stage TEXT,              -- Postup phase that hands this rank out when completed
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_department_ranks_dept ON department_ranks(department_id, sort_order);

ALTER TABLE roster_member_departments ADD COLUMN rank_id TEXT;
ALTER TABLE department_sections ADD COLUMN visible_ranks TEXT;
ALTER TABLE department_forms ADD COLUMN visible_ranks TEXT;
ALTER TABLE announcements ADD COLUMN visible_ranks TEXT;
ALTER TABLE internal_rules ADD COLUMN visible_ranks TEXT;
