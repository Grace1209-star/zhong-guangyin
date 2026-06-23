import { Injectable } from '@nestjs/common'
import { db } from '@/db'
import { goals, checkIns } from '@/db/schema'
import { eq, desc } from 'drizzle-orm'
import type { NewGoal, Goal } from '@/db/schema'

@Injectable()
export class GoalsService {
  async findAll(): Promise<Goal[]> {
    return await db.select().from(goals)
  }

  async findById(id: number): Promise<Goal | undefined> {
    const result = await db.select().from(goals).where(eq(goals.id, id))
    return result[0]
  }

  async create(goalData: NewGoal): Promise<Goal> {
    const now = new Date().toISOString()
    const result = await db.insert(goals).values({
      ...goalData,
      startDate: now,
      createdAt: now,
      updatedAt: now
    }).returning()
    return result[0]
  }

  async update(id: number, goalData: Partial<NewGoal>): Promise<Goal | undefined> {
    const now = new Date().toISOString()
    const result = await db.update(goals)
      .set({
        ...goalData,
        updatedAt: now
      })
      .where(eq(goals.id, id))
      .returning()
    return result[0]
  }

  async delete(id: number): Promise<void> {
    await db.delete(goals).where(eq(goals.id, id))
  }

  // 打卡后更新目标进度（累计天数 + 连续天数）
  async updateProgressAfterCheckIn(id: number): Promise<{ goal: Goal; completed: boolean; streakReset: boolean }> {
    const goal = await this.findById(id)
    if (!goal) throw new Error('Goal not found')

    const now = new Date()
    const today = now.toISOString().split('T')[0]

    // 获取该目标的所有打卡记录，按日期排序
    const allCheckIns = db.select({ date: checkIns.date })
      .from(checkIns)
      .where(eq(checkIns.goalId, id))
      .orderBy(desc(checkIns.date))
      .all()

    // 计算新的累计打卡次数
    const newTotalCheckins = allCheckIns.length

    // 计算连续打卡天数
    const uniqueDates = [...new Set(allCheckIns.map(c => c.date))].sort().reverse()
    let newStreakDays = 0
    
    // 检查是否今天已打卡（连续性的起点）
    if (uniqueDates.length > 0 && uniqueDates[0] === today) {
      for (let i = 0; i < uniqueDates.length; i++) {
        const expectedDate = new Date(today)
        expectedDate.setDate(expectedDate.getDate() - i)
        const expectedDateStr = expectedDate.toISOString().split('T')[0]
        
        if (uniqueDates[i] === expectedDateStr) {
          newStreakDays++
        } else {
          break
        }
      }
    }

    // 判断是否重置连续天数
    const streakReset = goal.streakDays > 0 && newStreakDays < goal.streakDays

    // 计算新的完成天数（累计有效打卡）
    const newCompletedDays = Math.min(newTotalCheckins, goal.targetDays)

    // 判断是否完成目标
    const completed = newCompletedDays >= goal.targetDays

    // 更新目标（使用正确的属性名）
    const updateData: Record<string, unknown> = {
      totalCheckins: newTotalCheckins,
      completedDays: newCompletedDays,
      streakDays: newStreakDays,
      status: completed ? 'completed' : 'active',
      updatedAt: now.toISOString()
    }

    const result = db.update(goals)
      .set(updateData)
      .where(eq(goals.id, id))
      .returning()
      .get()

    return { 
      goal: result, 
      completed,
      streakReset 
    }
  }

  // 轮回种植：完成后重新开始新一轮
  async restartGoal(id: number, newTargetDays?: number): Promise<Goal> {
    const goal = await this.findById(id)
    if (!goal) throw new Error('Goal not found')

    const now = new Date().toISOString()
    const newCycleCount = goal.cycleCount + 1
    const targetDays = newTargetDays || goal.targetDays

    const result = await db.update(goals)
      .set({
        targetDays: targetDays,
        completedDays: 0,
        totalCheckins: 0,
        streakDays: 0,
        cycleCount: newCycleCount,
        status: 'active',
        startDate: now,
        updatedAt: now
      })
      .where(eq(goals.id, id))
      .returning()
      .get()

    return result
  }

  // 获取目标的进度百分比
  getProgressPercent(goal: Goal): number {
    if (goal.targetDays === 0) return 0
    return Math.min(100, Math.round((goal.completedDays / goal.targetDays) * 100))
  }
}