-- Calendar events can be limited to picked roles/people: only they see the
-- event and can sign up. audience = web refs (like announcements), pick = the
-- raw Discord role ids + people the author chose (to prefill the editor).
ALTER TABLE calendar_events ADD COLUMN audience TEXT;
ALTER TABLE calendar_events ADD COLUMN audience_label TEXT;
ALTER TABLE calendar_events ADD COLUMN audience_pick TEXT;
