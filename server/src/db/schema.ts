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
  // 累计打卡总天数（花盆进度依据，断卡不清零）
  totalCheckins: integer('total_checkins').notNull().default(0),
  // 连续打卡天数（火苗天数，断卡重置）
  streakDays: integer('streak_days').notNull().default(0),
  // 轮回种植次数（完成一轮后可再种）
  cycleCount: integer('cycle_count').notNull().default(0),
  startDate: text('start_date').notNull(),
  status: text('status').notNull().default('active'),
  seedType: text('seed_type').notNull().default('apple'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString())
})

// 果实收集表（藏品柜）
export const fruits = sqliteTable('fruits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  goalId: integer('goal_id').notNull(),
  goalName: text('goal_name').notNull(),
  seedType: text('seed_type').notNull(),
  targetDays: integer('target_days').notNull(),
  completedAt: text('completed_at').notNull(),
  cycleCount: integer('cycle_count').notNull().default(1),
  createdAt: text('created_at').notNull().default(new Date().toISOString())
})

export const checkIns = sqliteTable('check_in', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  goalId: integer('goal_id').notNull(),
  goalName: text('goal_name').notNull(),
  createdAt: text('created_at').notNull().default(new Date().toISOString())
})

// 分享交流表
export const shares = sqliteTable('shares', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  content: text('content').notNull(),
  author: text('author').notNull().default('匿名用户'),
  goalId: integer('goal_id'),
  goalName: text('goal_name'),
  likes: integer('likes').notNull().default(0),
  createdAt: text('created_at').notNull().default(new Date().toISOString())
})

// 类型定义（放在表定义之后）
export type Goal = typeof goals.$inferSelect
export type NewGoal = typeof goals.$inferInsert
export type CheckIn = typeof checkIns.$inferSelect
export type NewCheckIn = typeof checkIns.$inferInsert
export type Fruit = typeof fruits.$inferSelect
export type NewFruit = typeof fruits.$inferInsert
export type Share = typeof shares.$inferSelect
export type NewShare = typeof shares.$inferInsert

// 名人名言库
export const QUOTES = [
  { text: '自律是自由的第一条件。', author: '黑格尔' },
  { text: '成功不是将来才有的，而是从决定去做的那一刻起，持续累积而成。', author: '佚名' },
  { text: '习惯若不是最好的仆人，便就是最差的主人。', author: '爱默生' },
  { text: '自律是对自己最大的尊重。', author: '佚名' },
  { text: '每一个优秀的人，都有一段沉默的时光。', author: '佚名' },
  { text: '坚持不是一种毅力，而是一种习惯。', author: '佚名' },
  { text: '你今天的努力，是幸运的伏笔。', author: '佚名' },
  { text: '成功的秘诀就是每天都比别人多努力一点。', author: '佚名' },
  { text: '任何值得做的事，就值得把它做好。', author: '佚名' },
  { text: '不积跬步，无以至千里；不积小流，无以成江海。', author: '荀子' },
  { text: '业精于勤，荒于嬉；行成于思，毁于随。', author: '韩愈' },
  { text: '宝剑锋从磨砺出，梅花香自苦寒来。', author: '佚名' },
  { text: '千里之行，始于足下。', author: '老子' },
  { text: '天行健，君子以自强不息。', author: '周易' },
  { text: '只有自律的人，才能获得真正的自由。', author: '康德' },
  { text: '自律是一个人最好的风水。', author: '佚名' },
  { text: '你的坚持，终将美好。', author: '佚名' },
  { text: '每天进步一点点，就是成功的开始。', author: '佚名' },
  { text: '优秀的习惯，是成功的阶梯。', author: '佚名' },
  { text: '自律给我自由。', author: 'KEEP' },
] as const