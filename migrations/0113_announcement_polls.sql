-- A poll attached to a site-wide announcement: options in poll_json
-- ({options: [...], anonymous}), one vote per person (changeable while it's
-- open), votes from the web and from buttons on the Discord post.
ALTER TABLE announcements ADD COLUMN poll_json TEXT;
ALTER TABLE announcements ADD COLUMN poll_closed_at TEXT;
-- {channelId, messageId, text} of the Discord post, so the buttons' counts can be updated
ALTER TABLE announcements ADD COLUMN discord_post TEXT;
CREATE TABLE announcement_votes (
  announcement_id TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  option_index INTEGER NOT NULL,
  voted_at TEXT NOT NULL,
  PRIMARY KEY (announcement_id, discord_id)
);
