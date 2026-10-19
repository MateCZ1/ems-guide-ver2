-- Public forms of a department (e.g. Psychology's psychotest requests), built
-- like a Google form and filled on the public website after a Discord login.
-- Separate from the internal department forms (operation protocols etc.),
-- which lose the short-lived "public" switch from 0074 (never used live).
ALTER TABLE department_forms DROP COLUMN public;
ALTER TABLE department_forms DROP COLUMN public_intro;
ALTER TABLE department_form_entries DROP COLUMN source;
ALTER TABLE department_form_entries DROP COLUMN author_contact;

CREATE TABLE public_forms (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  questions TEXT NOT NULL DEFAULT '[]',  -- JSON [{id,type,title,help,required,options,other,scale}]
  accepting INTEGER NOT NULL DEFAULT 0,  -- shown and open on the public website
  confirmation TEXT,                     -- message after sending
  one_per_person INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  created_by_name TEXT,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
CREATE INDEX idx_public_forms_dept ON public_forms(department_id, sort_order);

CREATE TABLE public_form_responses (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  form_title TEXT NOT NULL,
  questions TEXT NOT NULL,               -- snapshot of the questions when answered
  answers TEXT NOT NULL,                 -- JSON {questionId: string | string[]}
  respondent_id TEXT NOT NULL,           -- Discord id
  respondent_name TEXT,
  respondent_username TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'progress', 'done', 'rejected')),
  reply TEXT,                            -- the respondent sees it on the website
  internal_note TEXT,
  dm_status TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
CREATE INDEX idx_public_form_responses_form ON public_form_responses(form_id, created_at);
CREATE INDEX idx_public_form_responses_dept ON public_form_responses(department_id, status);
CREATE INDEX idx_public_form_responses_person ON public_form_responses(respondent_id, form_id);
