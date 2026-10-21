-- Redaktoři aktualit: seznam vedený webem (role je na oznamovacím serveru,
-- přihlášení ale čte role jen z přístupového serveru). Web ho drží v souladu
-- s držiteli role — při přidání/odebrání na webu i každou hodinu.
CREATE TABLE news_editors (
  discord_id TEXT PRIMARY KEY,
  added_at TEXT NOT NULL,
  added_by_name TEXT
);
