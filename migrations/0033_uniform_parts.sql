-- FiveM clothing parts per uniform side: JSON [{ label, model, textures: [..] }]
-- in display order (default template: Scarf and chains … Masks).
ALTER TABLE uniforms ADD COLUMN parts_female TEXT NOT NULL DEFAULT '[]';
ALTER TABLE uniforms ADD COLUMN parts_male TEXT NOT NULL DEFAULT '[]';
