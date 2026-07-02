-- 种光阴数据库初始化脚本
-- 在 Supabase SQL Editor 中执行此文件

-- 系统健康检查表
CREATE TABLE IF NOT EXISTS health_check (
  id SERIAL PRIMARY KEY,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 目标表
CREATE TABLE IF NOT EXISTS goals (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL DEFAULT '其他',
  seed_type VARCHAR(20) NOT NULL DEFAULT 'apple',
  difficulty VARCHAR(20) NOT NULL DEFAULT 'medium',
  target_days INTEGER NOT NULL DEFAULT 21,
  completed_days INTEGER NOT NULL DEFAULT 0,
  streak_days INTEGER NOT NULL DEFAULT 0,
  last_checkin_date VARCHAR(10),
  freeze_streak INTEGER NOT NULL DEFAULT 0,
  streak_status VARCHAR(20) NOT NULL DEFAULT 'active',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  total_checkins INTEGER NOT NULL DEFAULT 0,
  cycle_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS goals_status_idx ON goals(status);
CREATE INDEX IF NOT EXISTS goals_created_at_idx ON goals(created_at);

-- 打卡记录表
CREATE TABLE IF NOT EXISTS check_ins (
  id SERIAL PRIMARY KEY,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  date VARCHAR(10) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS check_ins_goal_id_idx ON check_ins(goal_id);
CREATE INDEX IF NOT EXISTS check_ins_date_idx ON check_ins(date);

-- 分享表
CREATE TABLE IF NOT EXISTS shares (
  id SERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS shares_created_at_idx ON shares(created_at);

-- 果实收集表
CREATE TABLE IF NOT EXISTS fruits (
  id SERIAL PRIMARY KEY,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  goal_name VARCHAR(100) NOT NULL,
  seed_type VARCHAR(20) NOT NULL,
  completed_days INTEGER NOT NULL,
  target_days INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS fruits_goal_id_idx ON fruits(goal_id);
CREATE INDEX IF NOT EXISTS fruits_created_at_idx ON fruits(created_at);
