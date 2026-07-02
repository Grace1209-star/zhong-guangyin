import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'

@Injectable()
export class StatsService {
  private getClient() {
    return getSupabaseClient()
  }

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
    const supabase = this.getClient()
    
    // 总打卡次数
    const { count: totalCheckIns } = await supabase.from('check_ins').select('*', { count: 'exact', head: true })
    
    // 目标统计
    const { data: allGoals } = await supabase.from('goals').select('*')
    const totalGoals = allGoals?.length || 0
    const completedGoals = allGoals?.filter(g => g.status === 'completed').length || 0
    const activeGoals = allGoals?.filter(g => g.status === 'active').length || 0
    
    // 完成率
    const completionRate = totalGoals > 0 
      ? Math.round((completedGoals / totalGoals) * 100) 
      : 0
    
    // 连续打卡天数
    const streakDays = await this.calculateStreak()
    
    // 最长连续打卡天数
    const longestStreak = await this.calculateLongestStreak()
    
    // 本周打卡趋势
    const weeklyCheckIns = await this.getWeeklyCheckIns()
    
    // 本月打卡次数
    const monthlyCheckIns = await this.getMonthlyCheckIns()
    
    // 最常打卡的分类
    const mostCheckedCategory = await this.getMostCheckedCategory()
    
    return {
      totalCheckIns: totalCheckIns || 0,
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
    const supabase = this.getClient()
    const { data: allGoals } = await supabase.from('goals').select('*')
    
    return allGoals?.map(goal => ({
      goalId: goal.id,
      goalName: goal.name,
      category: goal.category,
      completedDays: goal.completed_days,
      targetDays: goal.target_days,
      progress: Math.min(100, Math.round((goal.completed_days / goal.target_days) * 100))
    })) || []
  }

  private async calculateStreak(): Promise<number> {
    const supabase = this.getClient()
    const { data: allGoals } = await supabase.from('goals').select('streak_days')
    
    if (!allGoals || allGoals.length === 0) return 0
    
    // 返回所有目标中最高的连续天数
    return Math.max(...allGoals.map(g => g.streak_days || 0))
  }

  private async calculateLongestStreak(): Promise<number> {
    const supabase = this.getClient()
    const { data: allCheckIns } = await supabase.from('check_ins').select('date').order('date', { ascending: false })
    
    if (!allCheckIns || allCheckIns.length === 0) return 0
    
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
    const supabase = this.getClient()
    const weekDays: number[] = []
    const today = new Date()
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      const { count } = await supabase.from('check_ins').select('*', { count: 'exact', head: true }).eq('date', dateStr)
      weekDays.push(count || 0)
    }
    
    return weekDays
  }

  private async getMonthlyCheckIns(): Promise<number> {
    const supabase = this.getClient()
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const firstDayStr = firstDayOfMonth.toISOString().split('T')[0]
    
    const { count } = await supabase.from('check_ins').select('*', { count: 'exact', head: true }).gte('date', firstDayStr)
    return count || 0
  }

  async getHeatmapData(months: number = 12): Promise<Record<string, number>> {
    const supabase = this.getClient()
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - months)
    const startDateStr = startDate.toISOString().split('T')[0]

    const { data: allCheckIns } = await supabase
      .from('check_ins')
      .select('date')
      .gte('date', startDateStr)
      .order('date', { ascending: true })

    if (!allCheckIns || allCheckIns.length === 0) return {}

    const heatmap: Record<string, number> = {}
    for (const checkIn of allCheckIns) {
      heatmap[checkIn.date] = (heatmap[checkIn.date] || 0) + 1
    }

    return heatmap
  }

  private async getMostCheckedCategory(): Promise<string> {
    const supabase = this.getClient()
    const { data: allCheckIns } = await supabase.from('check_ins').select('goal_id')
    
    if (!allCheckIns || allCheckIns.length === 0) return '无'
    
    // 获取每个目标的分类
    const { data: allGoals } = await supabase.from('goals').select('id, category')
    const goalCategories: Record<number, string> = {}
    allGoals?.forEach(g => goalCategories[g.id] = g.category)
    
    // 计算各分类的打卡次数
    const categoryCount: Record<string, number> = {}
    allCheckIns.forEach(c => {
      const category = goalCategories[c.goal_id] || '其他'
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