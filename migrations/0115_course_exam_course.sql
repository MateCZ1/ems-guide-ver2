-- Závěrečné testy podle kurzu (BLS, ALS, ALS+). Dosavadní pokusy patří ALS+.
ALTER TABLE als_exam_attempts ADD COLUMN course_id TEXT NOT NULL DEFAULT 'alsplus';
CREATE INDEX idx_als_exam_course ON als_exam_attempts(discord_id, course_id, passed);
