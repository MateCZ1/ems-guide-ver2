-- Zápis do služby: clock in / clock out, from the web or Discord buttons.
-- A forgotten shift is caught by a check every few hours ("are you still on
-- duty?"); without an answer it ends at the last confirmation and waits for
-- leadership approval (until then it doesn't count). Shift hours are the base
-- of the bonus calculation per period (settings in bot_config 'duty_settings').
CREATE TABLE duty_shifts (
  id TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL,
  member_name TEXT,
  started_at TEXT NOT NULL,
  ended_at TEXT,                      -- NULL = on duty right now
  last_confirmed_at TEXT NOT NULL,    -- start, a "still on duty" answer, or activity
  check_sent_at TEXT,                 -- the pending "still on duty?" question
  end_reason TEXT,                    -- manual | earlier | discord | timeout | max | admin | replaced
  review TEXT,                        -- NULL counts; pending (waits for leadership) | approved | rejected
  original_ended_at TEXT,             -- before a correction
  edited_by_name TEXT,
  edited_at TEXT,
  reviewed_by_name TEXT,
  reviewed_at TEXT,
  source TEXT,                        -- web | discord
  created_at TEXT NOT NULL
);
CREATE INDEX idx_duty_shifts_open ON duty_shifts(ended_at, discord_id);
CREATE INDEX idx_duty_shifts_member ON duty_shifts(discord_id, started_at);
CREATE INDEX idx_duty_shifts_started ON duty_shifts(started_at);

-- a period whose hours were already turned into bonuses (so it isn't paid twice)
CREATE TABLE duty_bonus_runs (
  period_start TEXT PRIMARY KEY,
  period_end TEXT NOT NULL,
  total INTEGER NOT NULL,
  bonus_count INTEGER NOT NULL,
  created_by_name TEXT,
  created_at TEXT NOT NULL
);
