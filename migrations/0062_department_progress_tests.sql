-- Department "Postup" checklist (tasks per department, ticked per member by
-- the Chief) and department-only tests (own question sections + tests the
-- Chief assigns and grades).
CREATE TABLE department_tasks (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT '',     -- optional phase, e.g. "1. Nováček"
  title TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by_name TEXT
);
CREATE INDEX idx_department_tasks_dept ON department_tasks(department_id, sort_order);

CREATE TABLE department_task_progress (
  task_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  done_at TEXT NOT NULL,
  done_by_name TEXT,
  note TEXT,
  PRIMARY KEY (task_id, discord_id)
);
CREATE INDEX idx_department_task_progress_dept ON department_task_progress(department_id, discord_id);

-- NULL = site-wide (Administrace → Otázky do testů / Testy)
ALTER TABLE question_sections ADD COLUMN department_id TEXT;
ALTER TABLE tests ADD COLUMN department_id TEXT;
CREATE INDEX idx_tests_department ON tests(department_id);
