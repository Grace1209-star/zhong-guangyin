import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as Database from 'better-sqlite3'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { goals, checkIns, shares, fruits, SEED_TYPES } from './schema'

const sqlite = new (Database as any)('self-discipline.db')
export const db: BetterSQLite3Database = drizzle(sqlite)

// 初始化表
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT '其他',
    target_days INTEGER NOT NULL DEFAULT 30,
    completed_days INTEGER NOT NULL DEFAULT 0,
    total_checkins INTEGER NOT NULL DEFAULT 0,
    streak_days INTEGER NOT NULL DEFAULT 0,
    cycle_count INTEGER NOT NULL DEFAULT 0,
    start_date TEXT NOT NULL,
    end_date TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    seed_type TEXT NOT NULL DEFAULT 'apple',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS check_in (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    goal_id INTEGER NOT NULL,
    goal_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (goal_id) REFERENCES goals(id)
  )
`)

sqlite.exec(`
  CREATE INDEX IF NOT EXISTS idx_check_in_date ON check_in(date)
`)

sqlite.exec(`
  CREATE INDEX IF NOT EXISTS idx_check_in_goal_id ON check_in(goal_id)
`)

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS shares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    author TEXT NOT NULL DEFAULT '匿名用户',
    goal_id INTEGER,
    goal_name TEXT,
    likes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

sqlite.exec(`
  CREATE INDEX IF NOT EXISTS idx_shares_created_at ON shares(created_at)
`)

// 果实收集表（藏品柜）
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS fruits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL,
    goal_name TEXT NOT NULL,
    seed_type TEXT NOT NULL,
    target_days INTEGER NOT NULL,
    completed_at TEXT NOT NULL,
    cycle_count INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (goal_id) REFERENCES goals(id)
  )
`)

sqlite.exec(`
  CREATE INDEX IF NOT EXISTS idx_fruits_goal_id ON fruits(goal_id)
`)