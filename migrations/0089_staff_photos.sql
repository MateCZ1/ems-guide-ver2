-- Fotky zaměstnanců: jedna na člověka, nahraje si ji sám, vedení ji schválí.
-- Dokud není schválená, neukazuje se nikde (web, oddělení, Vedení, horní lišta).
CREATE TABLE staff_photos (
  discord_id TEXT PRIMARY KEY,
  photo_key TEXT,            -- schválená fotka (R2 public/staff/… nebo převzatá)
  approved_at TEXT,
  approved_by_name TEXT,
  pending_key TEXT,          -- čeká na schválení (R2 staff-pending/…, neveřejné)
  pending_at TEXT,
  reject_note TEXT,          -- poslední zamítnutí (uvidí ho zaměstnanec)
  updated_at TEXT NOT NULL
);

-- dosavadní fotky z „Vedení“ (u lidí ze seznamu zaměstnanců) a od vedoucích
-- oddělení se stávají schválenými fotkami zaměstnanců; fotku pak vlastní tahle tabulka
INSERT OR IGNORE INTO staff_photos (discord_id, photo_key, approved_at, approved_by_name, updated_at)
  SELECT discord_id, photo_key, datetime('now'), 'převzato z Vedení', datetime('now')
  FROM public_leaders WHERE discord_id IS NOT NULL AND discord_id != '' AND photo_key IS NOT NULL;
UPDATE public_leaders SET photo_key = NULL
  WHERE discord_id IS NOT NULL AND discord_id != '' AND photo_key IS NOT NULL
    AND photo_key IN (SELECT photo_key FROM staff_photos);

INSERT OR IGNORE INTO staff_photos (discord_id, photo_key, approved_at, approved_by_name, updated_at)
  SELECT d.discord_id, p.chief_photo_key, datetime('now'), 'převzato z oddělení', datetime('now')
  FROM public_departments p JOIN roster_member_departments d ON d.department_id = p.department_id AND d.is_chief = 1
  WHERE p.chief_photo_key IS NOT NULL;
UPDATE public_departments SET chief_photo_key = NULL
  WHERE chief_photo_key IS NOT NULL AND chief_photo_key IN (SELECT photo_key FROM staff_photos);
