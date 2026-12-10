-- Dotažení přestavby pozic (2026-12):
-- vozidla přiřazená zrušeným zkratkám vedení → Angel
INSERT OR IGNORE INTO vehicle_assignments (vehicle_id, scope, ref, role, created_at)
  SELECT vehicle_id, 'tag', 'Angel', MIN(role), MIN(created_at) FROM vehicle_assignments
  WHERE scope = 'tag' AND ref IN ('Director', 'Deputy', 'Head') GROUP BY vehicle_id;
DELETE FROM vehicle_assignments WHERE scope = 'tag' AND ref IN ('Director', 'Deputy', 'Head', 'MD', 'AMT');

-- koeficienty bonusu podle hodnosti: stejní lidé, stejný koeficient (LP jako SP)
UPDATE bot_config SET value = json_set(value, '$.rankCoef', json_object(
    'Angel', json_extract(value, '$.rankCoef.Director'),
    'LP', json_extract(value, '$.rankCoef.AP'),
    'SP', json_extract(value, '$.rankCoef.AP'),
    'AP', json_extract(value, '$.rankCoef.MD'),
    'RES', json_extract(value, '$.rankCoef.RES'),
    'SPM', json_extract(value, '$.rankCoef.SPM'),
    'APM', json_extract(value, '$.rankCoef.APM'),
    'PM', json_extract(value, '$.rankCoef.PM'),
    'EMT', json_extract(value, '$.rankCoef.EMT')))
  WHERE key = 'duty_settings' AND json_extract(value, '$.rankCoef.Director') IS NOT NULL;

-- náborové inzeráty oddělení: kontakty na nové volačky
UPDATE department_postings SET title = replace(title, 'AP-1 Paul Colt', 'SP-1 Paul Colt'), content = replace(content, 'AP-1 Paul Colt', 'SP-1 Paul Colt');
UPDATE department_postings SET title = replace(title, 'AP-2 Vivi LeclercSainz', 'Angel-3 Vivi LeclercSainz'), content = replace(content, 'AP-2 Vivi LeclercSainz', 'Angel-3 Vivi LeclercSainz');
UPDATE department_postings SET title = replace(title, 'AP-3 M.Collins', 'SP-2 M.Collins'), content = replace(content, 'AP-3 M.Collins', 'SP-2 M.Collins');
