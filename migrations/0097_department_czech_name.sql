-- Veřejný web: český název oddělení (anglický z intranetu se pak ukáže menším písmem pod ním).
ALTER TABLE public_departments ADD COLUMN name_cs TEXT;
