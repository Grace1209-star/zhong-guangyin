import { Injectable } from '@nestjs/common'
import { db } from '@/db'
import { checkIns, goals } from '@/db/schema'
import { count, eq, desc, sql } from 'drizzle-orm'
import { CheckInsService } from '@/modules/checkins/checkins.service'

@Injectable()
export class StatsService {
  constructor(private checkInsService: CheckInsService) {}

  async getOverview(): Promise<{
    totalCheckIns: number
    streakDays: number
    longestStreak: number
    totalGoals: number
    completedGoals: number
    activeGoals: number
    completionRate: number
    weeklyCheckIns: number[]
    monthlyCheckIns: number
    mostCheckedCategory: string
  }> {
    // 总打卡次数
    const totalCheckInsResult = await db.select({ count: count() }).from(checkIns)
    const totalCheckIns = totalCheckInsResult[0]?.count || 0
    
    // 目标统计
    const allGoals = await db.select().from(goals)
    const totalGoals = allGoals.length
    const completedGoals = allGoals.filter(g => g.status === 'completed').length
    const activeGoals = allGoals.filter(g => g.status === 'active').length
    
    // 完成率（基于目标完成情况）
    const completionRate = totalGoals > 0 
      ? Math.round((completedGoals / totalGoals) * 100) 
      : 0
    
    // 连续打卡天数
    const streakDays = await this.checkInsService.calculateStreak()
    
    // 最长连续打卡天数（需要计算历史最长）
    const longestStreak = await this.calculateLongestStreak()
    
    // 本周打卡趋势
    const weeklyCheckIns = await this.getWeeklyCheckIns()
    
    // 本月打卡次数
    const monthlyCheckIns = await this.getMonthlyCheckIns()
    
    // 最常打卡的分类
    const mostCheckedCategory = await this.getMostCheckedCategory()
    
    return {
      totalCheckIns,
      streakDays,
      longestStreak,
      totalGoals,
      completedGoals,
      activeGoals,
      completionRate,
      weeklyCheckIns,
      monthlyCheckIns,
      mostCheckedCategory
    }
  }

  async getGoalsProgress(): Promise<{
    goalId: number
    goalName: string
    category: string
    completedDays: number
    targetDays: number
    progress: number
  }[]> {
    const allGoals = await db.select().from(goals)
    
    return allGoals.map(goal => ({
      goalId: goal.id,
      goalName: goal.name,
      category: goal.category,
      completedDays: goal.completedDays,
      targetDays: goal.targetDays,
      progress: Math.min(100, Math.round((goal.completedDays / goal.targetDays) * 100))
    }))
  }

  private async calculateLongestStreak(): Promise<number> {
    const allCheckIns = await db.select({ date: checkIns.date })
      .from(checkIns)
      .orderBy(desc(checkIns.date))
    
    if (allCheckIns.length === 0) return 0
    
    const uniqueDates = [...new Set(allCheckIns.map(c => c.date))].sort().reverse()
    
    let maxStreak = 1
    let currentStreak = 1
    
    for (let i = 1; i < uniqueDates.length; i++) {
      const prevDate = new Date(uniqueDates[i - 1])
      const currDate = new Date(uniqueDates[i])
      const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (diffDays === 1) {
        currentStreak++
        maxStreak = Math.max(maxStreak, currentStreak)
      } else {
        currentStreak = 1
      }
    }
    
    return maxStreak
  }

  private async getWeeklyCheckIns(): Promise<number[]> {
    const weekDays: number[] = []
    const today = new Date()
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      const checkInsOnDate = await db.select({ count: count() })
        .from(checkIns)
        .where(eq(checkIns.date, dateStr))
      
      weekDays.push(Number(checkInsOnDate[0]?.count || 0))
    }
    
    return weekDays
  }

  private async getMonthlyCheckIns(): Promise<number> {
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const firstDayStr = firstDayOfMonth.toISOString().split('T')[0]
    
    const result = await db.select({ count: count() })
      .from(checkIns)
      .where(sql`date >= ${firstDayStr}`)
    
    return result[0]?.count || 0
  }

  private async getMostCheckedCategory(): Promise<string> {
    // 获取所有打卡记录对应的目标
    const allCheckIns = await db.select({ goalId: checkIns.goalId }).from(checkIns)
    
    if (allCheckIns.length === 0) return '无'
    
    // 获取每个目标的分类
    const goalCategories: Record<number, string> = {}
    const allGoals = await db.select().from(goals)
    allGoals.forEach(g => goalCategories[g.id] = g.category)
    
    // 计算各分类的打卡次数
    const categoryCount: Record<string, number> = {}
    allCheckIns.forEach(c => {
      const category = goalCategories[c.goalId] || '其他'
      categoryCount[category] = (categoryCount[category] || 0) + 1
    })
    
    // 找出最多打卡的分类
    let maxCategory = '其他'
    let maxCount = 0
    Object.entries(categoryCount).forEach(([category, count]) => {
      if (count > maxCount) {
        maxCategory = category
        maxCount = count
      }
    })
    
    return maxCategory
  }
}