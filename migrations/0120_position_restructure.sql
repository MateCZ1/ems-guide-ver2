-- Přestavba pozic (2026-11):
--   vedení:     Hospital Director + Deputy Director → oba zkratka Angel
--               (Angel-1 = ředitel, Angel-2+ = zástupci); Assistant Director (Head) zrušen
--   interní:    Lead Physician (LP, nová) → Senior Physician (SP, nová, = staří AP)
--               → Attending Physician (AP, = staří MD) → Resident Doctor (RES); Intern Doctor (MD) zrušen
--   výjezdové:  SPM → APM → PM → EMT; Advanced EMT (AMT) zrušen, lidé → PM

-- ---------- pozice ----------
DELETE FROM roster_positions WHERE id IN ('assistant-director', 'intern-doctor', 'advanced-emt');
UPDATE roster_positions SET tag = 'Angel', sort_order = 10 WHERE id = 'hospital-director';
UPDATE roster_positions SET tag = 'Angel', sort_order = 20 WHERE id = 'deputy-director';
INSERT INTO roster_positions (id, name, tag, sort_order, created_at) VALUES
  ('lead-physician', 'Lead Physician', 'LP', 30, '2026-11-19T12:00:00.000Z'),
  ('senior-physician', 'Senior Physician', 'SP', 40, '2026-11-19T12:00:00.000Z');
UPDATE roster_positions SET sort_order = 50 WHERE id = 'attending-physician';
UPDATE roster_positions SET sort_order = 60 WHERE id = 'resident-doctor';
UPDATE roster_positions SET sort_order = 70 WHERE id = 'supervisory-paramedic';
UPDATE roster_positions SET sort_order = 80 WHERE id = 'advanced-paramedic';
UPDATE roster_positions SET sort_order = 90 WHERE id = 'paramedic';
UPDATE roster_positions SET sort_order = 100 WHERE id = 'emt';

-- ---------- lidé (aktivní: čísla seřazená bez mezer; neaktivní jen nová zkratka) ----------
UPDATE roster_members SET tag = 'Angel', number = 1 WHERE tag = 'Director' AND discord_id = '352475320592367619';
UPDATE roster_members SET tag = 'Angel', number = 2 WHERE tag = 'Deputy' AND discord_id = '917451503281786911';
UPDATE roster_members SET tag = 'Angel', number = 3 WHERE tag = 'Deputy' AND discord_id = '551064406843326478';
UPDATE roster_members SET tag = 'Angel', number = 3 + number WHERE tag IN ('Director', 'Deputy', 'Head');
-- AP → SP před MD → AP (pořadí je důležité)
UPDATE roster_members SET tag = 'SP', number = 1 WHERE tag = 'AP' AND discord_id = '667809832128086047';
UPDATE roster_members SET tag = 'SP', number = 2 WHERE tag = 'AP' AND discord_id = '714551358417535107';
UPDATE roster_members SET tag = 'SP' WHERE tag = 'AP';
UPDATE roster_members SET tag = 'AP' WHERE tag = 'MD';
UPDATE roster_members SET tag = 'PM', number = 5 WHERE tag = 'AMT' AND discord_id = '697211439018147881';
UPDATE roster_members SET tag = 'PM' WHERE tag = 'AMT';

-- ---------- uniformy ----------
-- AEMT výjezdová uniforma pryč (obrázky v R2 se mažou zvlášť)
DELETE FROM uniform_images WHERE uniform_id = '0c44d3db-e030-4a99-b9fd-2e80c93e9dc7';
DELETE FROM uniform_ranks WHERE uniform_id = '0c44d3db-e030-4a99-b9fd-2e80c93e9dc7';
DELETE FROM uniforms WHERE id = '0c44d3db-e030-4a99-b9fd-2e80c93e9dc7';
DELETE FROM uniform_ranks WHERE tag IN ('AMT', 'Director', 'Deputy', 'Head');
-- SP dostane uniformy starého AP, AP uniformy starého MD
UPDATE uniform_ranks SET tag = 'SP' WHERE tag = 'AP';
UPDATE uniform_ranks SET tag = 'AP' WHERE tag = 'MD';
UPDATE uniforms SET title = 'Interní uniforma Senior Physician' WHERE id = '40603956-b870-44b5-b5f8-3dcfc7ec8f67';
UPDATE uniforms SET title = 'Interní uniforma Attending Physician' WHERE id = '0a05ba20-4c6c-4c3d-812e-64f593eb1097';
-- LP: kopie SP — společné interní uniformy sdílí, vlastní interní uniforma je samostatná kopie
INSERT INTO uniform_ranks (uniform_id, tag)
  SELECT uniform_id, 'LP' FROM uniform_ranks WHERE tag = 'SP' AND uniform_id != '40603956-b870-44b5-b5f8-3dcfc7ec8f67';
INSERT INTO uniforms (id, title, variant, sort_order, updated_by_id, updated_by_name, updated_at, body_female, body_male, parts_female, parts_male, department_id)
  SELECT 'lead-physician-interni', 'Interní uniforma Lead Physician', variant, sort_order, updated_by_id, updated_by_name, '2026-11-19T12:00:00.000Z', body_female, body_male, parts_female, parts_male, department_id
  FROM uniforms WHERE id = '40603956-b870-44b5-b5f8-3dcfc7ec8f67';
INSERT INTO uniform_ranks (uniform_id, tag) VALUES ('lead-physician-interni', 'LP');
INSERT INTO uniform_images (id, uniform_id, filename, content_type, size, r2_key, uploaded_by_id, uploaded_by_name, uploaded_at, gender)
  SELECT 'lp-' || id, 'lead-physician-interni', filename, content_type, size, r2_key, uploaded_by_id, uploaded_by_name, uploaded_at, gender
  FROM uniform_images WHERE uniform_id = '40603956-b870-44b5-b5f8-3dcfc7ec8f67';

-- ---------- Discord role hodností: Angel-1 = ředitel, Angel = zástupci; SP/LP doplní správce ----------
UPDATE bot_config SET value = json_set(json_remove(value, '$.Director', '$.Deputy', '$.Head', '$.MD', '$.AMT', '$.AP'),
    '$."Angel-1"', json_extract(value, '$.Director'),
    '$.Angel', json_extract(value, '$.Deputy'),
    '$.AP', json_extract(value, '$.MD'),
    '$.SP', json_extract(value, '$.AP'))
  WHERE key = 'rank_roles';

-- ---------- pravidla ----------
INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('medical_records_min_position', 'resident-doctor', '2026-11-19T12:00:00.000Z', 'Přestavba pozic')
  ON CONFLICT(key) DO UPDATE SET value = 'resident-doctor', updated_at = excluded.updated_at, updated_by_name = excluded.updated_by_name;
-- oznámení cílené na hodnosti: stejní lidé jako dřív
UPDATE announcements SET audience = '{"tags":["LP","SP","AP","RES","SPM","APM","PM"],"departments":[],"chiefs":[],"people":[]}'
  WHERE id = '3941a943-459d-461a-af03-70531e5dc158';
