-- Online objednání pacientů: každé oddělení si ho zapíná samo a chief určí, kdo ho vyřizuje.
CREATE TABLE booking_settings (
  department_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  handlers TEXT NOT NULL DEFAULT '[]', -- JSON [discord id]; empty = the Chief handles them
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,           -- the request ID for /stav
  department_id TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  person_key TEXT NOT NULL,            -- online ID or the folded name: one open booking per department
  contact_id TEXT NOT NULL DEFAULT '', -- online ID, when signed in (gets a DM)
  reason TEXT NOT NULL,
  slots TEXT NOT NULL,                 -- JSON ["YYYY-MM-DDTHH:MM"] Prague time
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'offered', 'confirmed', 'rejected', 'cancelled', 'done', 'noshow')),
  slot TEXT,                           -- the offered or agreed time
  handler_id TEXT,
  handler_name TEXT,
  event_id TEXT,
  reply TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_bookings_dept ON bookings(department_id, status, created_at);
CREATE INDEX idx_bookings_person ON bookings(person_key, department_id);
