-- Uniforms can belong to one department (shown only on its page, to its
-- members) instead of to ranks; NULL = the rank-based "Oblečení" page.
ALTER TABLE uniforms ADD COLUMN department_id TEXT;
CREATE INDEX idx_uniforms_department ON uniforms(department_id);
-- The department's optional "Oblečení" section, switched on by its Chief/admin.
ALTER TABLE roster_departments ADD COLUMN uniforms_enabled INTEGER NOT NULL DEFAULT 0;
