-- One row per eligible voter of a promotion request, snapshotted when the
-- request is filed (everyone with the admin or super admin Discord role, one
-- row per person, the applicant excluded). vote is NULL until they vote,
-- then 'for' or 'against' (changeable while the vote is open).
CREATE TABLE promotion_votes (
  request_id TEXT NOT NULL,
  voter_id TEXT NOT NULL,
  voter_name TEXT,
  vote TEXT,
  voted_at TEXT,
  PRIMARY KEY (request_id, voter_id)
);

CREATE INDEX idx_promotion_votes_voter ON promotion_votes(voter_id);
