CREATE TABLE users (
  discord_id TEXT PRIMARY KEY,
  username TEXT,
  display_name TEXT,
  realms TEXT NOT NULL DEFAULT '[]',
  favorites TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '{}',
  recent TEXT NOT NULL DEFAULT '[]',
  read TEXT NOT NULL DEFAULT '[]',
  completed_scenarios TEXT NOT NULL DEFAULT '[]',
  time_badges TEXT NOT NULL DEFAULT '[]',
  seen_secret_badges TEXT,
  daily_bonus_streak INTEGER NOT NULL DEFAULT 0,
  daily_bonus_best_streak INTEGER NOT NULL DEFAULT 0,
  daily_bonus_count INTEGER NOT NULL DEFAULT 0,
  daily_bonus_correct_count INTEGER NOT NULL DEFAULT 0,
  daily_bonus_correct_streak INTEGER NOT NULL DEFAULT 0,
  daily_bonus_best_correct_streak INTEGER NOT NULL DEFAULT 0,
  daily_bonus_monthly_best_streak INTEGER NOT NULL DEFAULT 0,
  daily_bonus_monthly_best_month_key TEXT,
  daily_bonus_last_correct INTEGER,
  daily_bonus_last_date TEXT,
  is_test_champion INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT
);

CREATE INDEX idx_users_is_test_champion ON users(is_test_champion);
CREATE INDEX idx_users_daily_bonus_last_date ON users(daily_bonus_last_date);
