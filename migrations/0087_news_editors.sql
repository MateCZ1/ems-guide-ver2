-- Redaktoři (Discord role) píšou aktuality; když je zapnuté schvalování,
-- jejich článek čeká na vedení (review_status = 'pending' / 'returned').
ALTER TABLE public_news ADD COLUMN review_status TEXT;
ALTER TABLE public_news ADD COLUMN review_note TEXT;
ALTER TABLE public_news ADD COLUMN reviewed_by_name TEXT;
