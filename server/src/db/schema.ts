import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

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