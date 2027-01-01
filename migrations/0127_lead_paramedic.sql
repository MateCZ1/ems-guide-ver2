-- Supervisory Paramedic (SPM) → Lead Paramedic (LPM)
UPDATE roster_positions SET name = 'Lead Paramedic', tag = 'LPM' WHERE tag = 'SPM';
UPDATE roster_members SET tag = 'LPM' WHERE tag = 'SPM';
UPDATE uniform_ranks SET tag = 'LPM' WHERE tag = 'SPM';
UPDATE uniforms SET title = replace(title, 'Supervisory Paramedic', 'Lead Paramedic') WHERE title LIKE '%Supervisory Paramedic%';
UPDATE vehicle_assignments SET ref = 'LPM' WHERE scope = 'tag' AND ref = 'SPM';
UPDATE bot_config SET value = json_remove(json_set(value, '$.rankCoef.LPM', json_extract(value, '$.rankCoef.SPM')), '$.rankCoef.SPM')
  WHERE key = 'duty_settings' AND json_extract(value, '$.rankCoef.SPM') IS NOT NULL;
UPDATE bot_config SET value = json_remove(json_set(value, '$.LPM', json_extract(value, '$.SPM')), '$.SPM')
  WHERE key = 'rank_roles' AND json_extract(value, '$.SPM') IS NOT NULL;
