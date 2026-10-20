-- Certifikáty o absolvování kurzu (např. veřejný kurz první pomoci).
-- Druh kurzu: co certifikát potvrzuje, volitelná platnost a oddělení, jehož
-- Chief smí certifikáty vystavovat (admini vždy).
CREATE TABLE certificate_courses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,                      -- co kurz obsahoval (na certifikátu)
  validity_months INTEGER NOT NULL DEFAULT 0,  -- 0 = bez omezení platnosti
  department_id TEXT,                    -- Chief tohoto oddělení smí vystavovat
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);

CREATE TABLE certificates (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,           -- SAMS-CRT-YYYY-NNN
  course_id TEXT,
  course_name TEXT NOT NULL,             -- snapshot
  course_description TEXT,               -- snapshot
  department_id TEXT,                    -- snapshot of the course's department
  holder_name TEXT NOT NULL,
  holder_online_id TEXT,                 -- Discord ID → „Moje smlouvy a certifikáty“
  completed_on TEXT NOT NULL,            -- YYYY-MM-DD
  valid_to TEXT,                         -- NULL = bez omezení
  note TEXT,                             -- volitelný doplňující text
  issued_by_id TEXT,
  issued_by_name TEXT NOT NULL,
  issued_by_role TEXT,
  created_at TEXT NOT NULL,
  public_token TEXT NOT NULL UNIQUE,
  revoked_at TEXT,
  revoked_by_name TEXT,
  revoke_reason TEXT
);
CREATE INDEX idx_certificates_holder ON certificates (holder_online_id);
CREATE INDEX idx_certificates_department ON certificates (department_id, created_at);
