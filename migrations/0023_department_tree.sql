-- Department pages become a two-level tree: top-level rows (parent_id NULL) are
-- sections shown as tiles on the department home, their children are pages.
ALTER TABLE department_sections ADD COLUMN parent_id TEXT;
CREATE INDEX idx_department_sections_parent ON department_sections(parent_id);

-- Department home settings chosen by the Chief: enabled widgets in order
-- (JSON array, NULL = default set), a short announcement, pinned page ids (JSON).
ALTER TABLE roster_departments ADD COLUMN widgets TEXT;
ALTER TABLE roster_departments ADD COLUMN announcement TEXT NOT NULL DEFAULT '';
ALTER TABLE roster_departments ADD COLUMN pinned_pages TEXT;

-- Every existing flat section becomes a section with one page holding its text,
-- matching the default template new departments get (see DEFAULT_DEPARTMENT_SECTIONS).
INSERT INTO department_sections (id, department_id, parent_id, title, content, sort_order, created_by_id, created_by_name, updated_at)
SELECT id || '-p1', department_id, id,
  CASE title WHEN 'O oddělení' THEN 'Základní informace' WHEN 'Protokoly oddělení' THEN 'Obecné postupy' ELSE title END,
  content, 10, created_by_id, created_by_name, updated_at
FROM department_sections WHERE parent_id IS NULL;

UPDATE department_section_attachments SET section_id = section_id || '-p1'
WHERE section_id IN (SELECT id FROM department_sections WHERE parent_id IS NULL);

UPDATE department_sections SET content = '' WHERE parent_id IS NULL;
