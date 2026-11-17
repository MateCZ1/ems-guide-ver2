-- Dotaz na pokračování: formální dopis vedení jednomu zaměstnanci kvůli delší neaktivitě.
-- Odpověď Ano / Ne na webu nebo tlačítkem v soukromé zprávě na Discordu, lhůta 3 dny;
-- bez odpovědi do lhůty = NE. NE / bez odpovědi čeká v Ke schválení (Propustit / Ponechat).
CREATE TABLE continuation_letters (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,         -- SAMS-DV-RRRR-NNN
  discord_id TEXT NOT NULL,
  member_name TEXT NOT NULL,           -- snapshot
  member_callsign TEXT,                -- snapshot, např. EMT-12
  salutation TEXT NOT NULL DEFAULT 'm',-- m = Vážený pane, f = Vážená paní
  note TEXT,                           -- vlastní odstavec od vedení
  last_duty_at TEXT,                   -- poslední nástup do služby v době odeslání
  created_by_id TEXT NOT NULL,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  deadline TEXT NOT NULL,
  dm_status TEXT,                      -- sent | failed
  dm_error TEXT,
  reminded_at TEXT,
  answer TEXT,                         -- yes | no | expired
  answer_note TEXT,
  answered_at TEXT,
  answered_via TEXT,                   -- web | discord
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  resolution TEXT,                     -- offboarded | kept (jen u NE / bez odpovědi)
  resolved_at TEXT,
  resolved_by_name TEXT
);
CREATE INDEX idx_continuation_member ON continuation_letters (discord_id, created_at);
CREATE INDEX idx_continuation_open ON continuation_letters (answer, deadline);
