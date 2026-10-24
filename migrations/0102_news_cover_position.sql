-- Aktuality: where the picture sits in the article — 'top' (under the perex) or
-- 'bottom' (under the text). The card on the news list always shows it.
ALTER TABLE public_news ADD COLUMN cover_position TEXT NOT NULL DEFAULT 'top';
