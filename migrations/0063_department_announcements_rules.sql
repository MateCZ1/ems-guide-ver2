-- Department announcements (a Chief posts to the members of their
-- department, optionally to be confirmed) and department rules (chapters +
-- published versions members confirm). NULL = the site-wide ones.
ALTER TABLE announcements ADD COLUMN department_id TEXT;
ALTER TABLE internal_rules ADD COLUMN department_id TEXT;
ALTER TABLE rules_revisions ADD COLUMN department_id TEXT;
CREATE INDEX idx_announcements_department ON announcements(department_id, created_at);
CREATE INDEX idx_internal_rules_department ON internal_rules(department_id, sort_order);
CREATE INDEX idx_rules_revisions_department ON rules_revisions(department_id, published_at);
