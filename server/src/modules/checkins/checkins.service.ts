import { Injectable } from '@nestjs/common'
import { db } from '@/db'
import { checkIns, goals } from '@/db/schema'
import { eq, desc, count, sql } from 'drizzle-orm'
import type { NewCheckIn, CheckIn } from '@/db/schema'
import { GoalsService } from '@/modules/goals/goals.service'

@Injectable()
export class CheckInsService {
  constructor(private goalsService: GoalsService) {}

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

  async create(checkInData: NewCheckIn): Promise<CheckIn> {
    // 检查是否已存在同一天的打卡记录
    const existing = await this.findByDate(checkInData.date)
    const duplicate = existing.find(c => c.goalId === checkInData.goalId)
    
    if (duplicate) {
      console.log('[CheckInsService] 今日已打卡，返回已有记录:', duplicate)
      return duplicate
    }

    const now = new Date().toISOString()
    const result = await db.insert(checkIns).values({
      ...checkInData,
      createdAt: now
    }).returning()
    
    // 更新目标的完成天数
    await this.goalsService.incrementCompletedDays(checkInData.goalId)
    
    return result[0]
  }

  async calculateStreak(): Promise<number> {
    // 获取所有打卡记录，按日期排序
    const allCheckIns = await db.select({ date: checkIns.date })
      .from(checkIns)
      .orderBy(desc(checkIns.date))
    
    if (allCheckIns.length === 0) {
      return 0
    }

    // 获取唯一的打卡日期列表
    const uniqueDates = [...new Set(allCheckIns.map(c => c.date))].sort().reverse()
    
    // 计算连续打卡天数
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

  async getStats(): Promise<{
    totalCheckIns: number
    streakDays: number
    mostCheckedGoal: string | null
  }> {
    // 总打卡次数
    const totalResult = await db.select({ count: count() }).from(checkIns)
    const totalCheckIns = totalResult[0]?.count || 0
    
    // 连续打卡天数
    const streakDays = await this.calculateStreak()
    
    // 最常打卡的目标
    const mostCheckedResult = await db.select({
      goalId: checkIns.goalId,
      goalName: checkIns.goalName,
      count: count()
    })
      .from(checkIns)
      .groupBy(checkIns.goalId, checkIns.goalName)
      .orderBy(desc(sql`count(*)`))
      .limit(1)
    
    const mostCheckedGoal = mostCheckedResult[0]?.goalName || null
    
    return {
      totalCheckIns,
      streakDays,
      mostCheckedGoal
    }
  }
}