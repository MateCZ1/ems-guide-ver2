-- The bell's unread counter runs on every page; with this it reads only the unread rows.
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(discord_id) WHERE read = 0;
