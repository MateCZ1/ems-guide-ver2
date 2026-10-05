-- Recruitment notices can require a written application from the applicant.
ALTER TABLE department_postings ADD COLUMN application_required INTEGER NOT NULL DEFAULT 0;
ALTER TABLE department_postings ADD COLUMN application_prompt TEXT;
ALTER TABLE department_accreditation_requests ADD COLUMN posting_id TEXT;
