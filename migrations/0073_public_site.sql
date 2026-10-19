-- Veřejný web nemocnice (bez přihlášení): aktuality, vedení, oddělení,
-- náborové přihlášky, stížnosti a pochvaly, zprávy pro vedení.

-- texts and contacts shown on the public site (hero, address, hours, …)
CREATE TABLE public_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TEXT,
  updated_by_name TEXT
);

CREATE TABLE public_news (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  perex TEXT,
  body TEXT NOT NULL,
  cover_key TEXT,
  category TEXT,
  published INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_by_id TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_public_news_published ON public_news(published, published_at);

-- the leadership shown on "Vedení nemocnice" (picked and ordered by admins)
CREATE TABLE public_leaders (
  id TEXT PRIMARY KEY,
  discord_id TEXT,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  bio TEXT,
  photo_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- which departments the public sees and how they are described there
CREATE TABLE public_departments (
  department_id TEXT PRIMARY KEY,
  visible INTEGER NOT NULL DEFAULT 1,
  description TEXT,
  photo_key TEXT,
  updated_at TEXT
);

-- open positions on "Kariéra" (empty = a general application only)
CREATE TABLE public_positions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  open INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE public_applications (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  position_id TEXT,
  position_title TEXT,
  name TEXT NOT NULL,
  age INTEGER,
  discord TEXT NOT NULL,
  phone TEXT,
  experience TEXT,
  motivation TEXT NOT NULL,
  availability TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'review', 'interview', 'accepted', 'rejected')),
  reply TEXT,
  internal_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT,
  discord_id TEXT,                 -- from the Discord login on the Kariéra page
  interview_at TEXT,               -- 'YYYY-MM-DDTHH:MM', Prague time
  interview_place TEXT,
  interview_response TEXT,         -- confirmed | reschedule (buttons in the bot's DM)
  interview_response_note TEXT,
  interview_response_at TEXT,
  dm_status TEXT                   -- 'sent' or why the DM didn't arrive
);
CREATE INDEX idx_public_applications_discord ON public_applications(discord_id, status);
CREATE INDEX idx_public_applications_status ON public_applications(status, created_at);

CREATE TABLE public_complaints (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('complaint', 'praise')),
  about_text TEXT,
  about_discord_id TEXT,
  happened_on TEXT,
  body TEXT NOT NULL,
  author_name TEXT,
  contact TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'investigating', 'resolved', 'rejected')),
  reply TEXT,
  internal_note TEXT,
  discipline_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
CREATE INDEX idx_public_complaints_status ON public_complaints(status, created_at);

CREATE TABLE public_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done')),
  created_at TEXT NOT NULL,
  handled_by_name TEXT,
  handled_at TEXT
);
