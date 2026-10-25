-- A department's public form can be shown in the website menu and on the home page,
-- and get its own short address (e.g. /psychotesty), so people find it without
-- knowing which department handles it.
ALTER TABLE public_forms ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public_forms ADD COLUMN short_path TEXT;
CREATE UNIQUE INDEX idx_public_forms_short_path ON public_forms(short_path) WHERE short_path IS NOT NULL;
