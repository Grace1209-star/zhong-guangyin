-- P1-4 断签温柔策略：新增 goals 表冻结相关字段
-- 迁移日期：2026-06-30

ALTER TABLE goals ADD COLUMN IF NOT EXISTS last_checkin_date VARCHAR(10);
ALTER TABLE goals ADD COLUMN IF NOT EXISTS freeze_streak INTEGER DEFAULT 0;
ALTER TABLE goals ADD COLUMN IF NOT EXISTS streak_status VARCHAR(20) DEFAULT 'active';

-- streak_status 取值说明：
-- 'active'       - 正常连续打卡中
-- 'frozen_gold'  - 黄金冻结（0-24h，可完全恢复 streak+1）
-- 'frozen_silver' - 白银冻结（24-48h，可恢复原值不+1）
-- 'broken'       - 断签已过期（>48h，温柔归零）
