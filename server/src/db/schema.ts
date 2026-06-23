import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

// 种子类型定义
export const SEED_TYPES = {
  apple: { name: '苹果', emoji: '🍎', color: '#ef4444' },
  banana: { name: '香蕉', emoji: '🍌', color: '#fbbf24' },
  grape: { name: '葡萄', emoji: '🍇', color: '#8b5cf6' },
  orange: { name: '橙子', emoji: '🍊', color: '#f97316' },
  strawberry: { name: '草莓', emoji: '🍓', color: '#ec4899' },
  watermelon: { name: '西瓜', emoji: '🍉', color: '#22c55e' },
  cherry: { name: '樱桃', emoji: '🍒', color: '#dc2626' },
  peach: { name: '桃子', emoji: '🍑', color: '#fb923c' },
} as const

export type SeedType = keyof typeof SEED_TYPES

export const goals = sqliteTable('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category').notNull().default('其他'),
  targetDays: integer('target_days').notNull().default(30),
  completedDays: integer('completed_days').notNull().default(0),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  status: text('status').notNull().default('active'),
  seedType: text('seed_type').notNull().default('apple'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString())
})

export const checkIns = sqliteTable('check_in', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  goalId: integer('goal_id').notNull(),
  goalName: text('goal_name').notNull(),
  createdAt: text('created_at').notNull().default(new Date().toISOString())
})

export type Goal = typeof goals.$inferSelect
export type NewGoal = typeof goals.$inferInsert
export type CheckIn = typeof checkIns.$inferSelect
export type NewCheckIn = typeof checkIns.$inferInsert