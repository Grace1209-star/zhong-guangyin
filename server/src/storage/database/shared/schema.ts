import { pgTable, serial, timestamp, varchar, integer, text, boolean, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 种子类型常量 - 与前端 seed-unlock.ts 的 PLANTABLE_SEEDS 保持一致
export const SEED_TYPES = [
  { value: 'apple', label: '苹果', emoji: '🍎', color: '#ff6b6b' },
  { value: 'orange', label: '橙子', emoji: '🍊', color: '#ffa502' },
  { value: 'lemon', label: '柠檬', emoji: '🍋', color: '#ffd93d' },
  { value: 'grape', label: '葡萄', emoji: '🍇', color: '#6c5ce7' },
  { value: 'peach', label: '桃子', emoji: '🍑', color: '#ffb8b8' },
  { value: 'strawberry', label: '草莓', emoji: '🍓', color: '#ff4757' },
  { value: 'blueberry', label: '蓝莓', emoji: '🫐', color: '#4a90e2' },
  { value: 'watermelon', label: '西瓜', emoji: '🍉', color: '#2ed573' },
  { value: 'mango', label: '芒果', emoji: '🥭', color: '#ffa502' },
  { value: 'pineapple', label: '菠萝', emoji: '🍍', color: '#ffd93d' },
  { value: 'coconut', label: '椰子', emoji: '🥥', color: '#8B4513' }
] as const

// 系统表 - 必须保留
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 目标表 - 存储用户的自律目标
export const goals = pgTable(
  "goals",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    category: varchar("category", { length: 50 }).notNull().default('其他'),
    seed_type: varchar("seed_type", { length: 20 }).notNull().default('apple'),
    difficulty: varchar("difficulty", { length: 20 }).notNull().default('medium'),
    target_days: integer("target_days").notNull().default(21),
    completed_days: integer("completed_days").notNull().default(0), // 累计打卡天数
    streak_days: integer("streak_days").notNull().default(0),       // 连续打卡天数
    last_checkin_date: varchar("last_checkin_date", { length: 10 }),
    freeze_streak: integer("freeze_streak").notNull().default(0),
    streak_status: varchar("streak_status", { length: 20 }).notNull().default('active'),
    // streak_status: 'active' | 'frozen_gold' | 'frozen_silver' | 'broken'
    status: varchar("status", { length: 20 }).notNull().default('active'),
    total_checkins: integer("total_checkins").notNull().default(0),
    cycle_count: integer("cycle_count").notNull().default(0), // 完成的轮数
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("goals_status_idx").on(table.status),
    index("goals_created_at_idx").on(table.created_at),
  ]
);

// 打卡记录表 - 存储每日打卡记录
export const checkIns = pgTable(
  "check_ins",
  {
    id: serial().primaryKey(),
    goal_id: integer("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
    date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD 格式
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("check_ins_goal_id_idx").on(table.goal_id), // 外键必须有索引
    index("check_ins_date_idx").on(table.date),
  ]
);

// 分享表 - 存储用户分享的内容
export const shares = pgTable(
  "shares",
  {
    id: serial().primaryKey(),
    content: text("content").notNull(),
    likes: integer("likes").notNull().default(0),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("shares_created_at_idx").on(table.created_at),
  ]
);

// 果实收集表 - 存储完成目标后的果实
export const fruits = pgTable(
  "fruits",
  {
    id: serial().primaryKey(),
    goal_id: integer("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
    goal_name: varchar("goal_name", { length: 100 }).notNull(),
    seed_type: varchar("seed_type", { length: 20 }).notNull(),
    completed_days: integer("completed_days").notNull(),
    target_days: integer("target_days").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("fruits_goal_id_idx").on(table.goal_id), // 外键必须有索引
    index("fruits_created_at_idx").on(table.created_at),
  ]
);

// 类型导出
export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;
export type CheckIn = typeof checkIns.$inferSelect;
export type NewCheckIn = typeof checkIns.$inferInsert;
export type Share = typeof shares.$inferSelect;
export type NewShare = typeof shares.$inferInsert;
export type Fruit = typeof fruits.$inferSelect;
export type NewFruit = typeof fruits.$inferInsert;