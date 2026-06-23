import { Injectable } from '@nestjs/common'
import { db } from '@/db'
import { checkIns, goals } from '@/db/schema'
import { eq, desc, count, sql } from 'drizzle-orm'
import type { NewCheckIn, CheckIn } from '@/db/schema'
import { GoalsService } from '@/modules/goals/goals.service'
import { FruitsService } from '@/modules/fruits/fruits.service'

@Injectable()
export class CheckInsService {
  constructor(
    private goalsService: GoalsService,
    private fruitsService: FruitsService
  ) {}

  async findAll(limit?: number): Promise<CheckIn[]> {
    const query = db.select().from(checkIns).orderBy(desc(checkIns.createdAt))
    if (limit) {
      return await query.limit(limit)
    }
    return await query
  }

  async findByDate(date: string): Promise<CheckIn[]> {
    return await db.select().from(checkIns).where(eq(checkIns.date, date))
  }

  async findByGoalId(goalId: number): Promise<CheckIn[]> {
    return await db.select().from(checkIns).where(eq(checkIns.goalId, goalId))
  }

  // 打卡并更新进度
  async create(checkInData: NewCheckIn): Promise<{ checkIn: CheckIn; goal: any; completed: boolean; streakReset: boolean }> {
    // 自动添加今天的日期（YYYY-MM-DD格式）
    const today = new Date().toISOString().split('T')[0]
    const date = checkInData.date || today
    
    // 检查是否已存在同一天的打卡记录
    const existing = await this.findByDate(date)
    const duplicate = existing.find(c => c.goalId === checkInData.goalId)
    
    if (duplicate) {
      console.log('[CheckInsService] 今日已打卡，返回已有记录:', duplicate)
      const goal = await this.goalsService.findById(checkInData.goalId)
      return { checkIn: duplicate, goal, completed: goal?.status === 'completed', streakReset: false }
    }

    const now = new Date().toISOString()
    
    // 获取目标名称
    const goalInfo = await this.goalsService.findById(checkInData.goalId!)
    if (!goalInfo) {
      throw new Error('目标不存在')
    }
    
    const result = db.insert(checkIns).values({
      goalId: checkInData.goalId!,
      goalName: goalInfo.name,
      date: date,
      createdAt: now
    }).returning().get()
    
    // 更新目标的进度（累计天数 + 连续天数）
    const { goal, completed, streakReset } = await this.goalsService.updateProgressAfterCheckIn(checkInData.goalId)
    
    // 如果目标完成，收获果实
    if (completed && goal) {
      console.log('[CheckInsService] 目标完成！收获果实:', goal.name)
      await this.fruitsService.harvestFruit({
        goalId: goal.id,
        goalName: goal.name,
        seedType: goal.seedType,
        targetDays: goal.targetDays,
        cycleCount: goal.cycleCount
      })
    }

    console.log('[CheckInsService] 打卡成功:', {
      goal: goal?.name,
      completedDays: goal?.completedDays,
      streakDays: goal?.streakDays,
      totalCheckins: goal?.totalCheckins,
      completed,
      streakReset
    })

    return { checkIn: result, goal, completed, streakReset }
  }

  // 计算全局连续打卡天数（所有目标合计）
  async calculateGlobalStreak(): Promise<number> {
    const allCheckIns = db.select({ date: checkIns.date })
      .from(checkIns)
      .orderBy(desc(checkIns.date))
      .all()
    
    if (allCheckIns.length === 0) return 0

    const uniqueDates = [...new Set(allCheckIns.map(c => c.date))].sort().reverse()
    
    let streak = 0
    const today = new Date().toISOString().split('T')[0]
    
    for (let i = 0; i < uniqueDates.length; i++) {
      const expectedDate = new Date(today)
      expectedDate.setDate(expectedDate.getDate() - i)
      const expectedDateStr = expectedDate.toISOString().split('T')[0]
      
      if (uniqueDates[i] === expectedDateStr) {
        streak++
      } else {
        break
      }
    }
    
    return streak
  }

  // 别名方法，用于兼容旧调用
  async calculateStreak(): Promise<number> {
    return this.calculateGlobalStreak()
  }

  async getStats(): Promise<{
    totalCheckIns: number
    streakDays: number
    mostCheckedGoal: string | null
  }> {
    const totalResult = db.select({ count: count() }).from(checkIns).all()
    const totalCheckIns = totalResult[0]?.count || 0
    
    const streakDays = await this.calculateGlobalStreak()
    
    const mostCheckedResult = db.select({
      goalId: checkIns.goalId,
      goalName: checkIns.goalName,
      count: count()
    })
      .from(checkIns)
      .groupBy(checkIns.goalId, checkIns.goalName)
      .orderBy(desc(sql`count(*)`))
      .limit(1)
      .all()
    
    const mostCheckedGoal = mostCheckedResult[0]?.goalName || null
    
    return {
      totalCheckIns,
      streakDays,
      mostCheckedGoal
    }
  }
}