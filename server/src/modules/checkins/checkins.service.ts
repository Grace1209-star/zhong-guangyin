import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'
import type { CheckIn, NewCheckIn } from '@/storage/database/shared/schema'
import { GoalsService } from '@/modules/goals/goals.service'
import { FruitsService } from '@/modules/fruits/fruits.service'

@Injectable()
export class CheckInsService {
  constructor(
    private goalsService: GoalsService,
    private fruitsService: FruitsService
  ) {}

  private getClient() {
    return getSupabaseClient()
  }

  async findAll(limit?: number): Promise<CheckIn[]> {
    const supabase = this.getClient()
    let query = supabase.from('check_ins').select('*').order('created_at', { ascending: false })
    if (limit) {
      const { data, error } = await query.limit(limit)
      if (error) throw error
      return data || []
    }
    const { data, error } = await query
    if (error) throw error
    return data || []
  }

  async findByDate(date: string): Promise<CheckIn[]> {
    const supabase = this.getClient()
    const { data, error } = await supabase.from('check_ins').select('*').eq('date', date)
    if (error) throw error
    return data || []
  }

  async findByGoalId(goalId: number): Promise<CheckIn[]> {
    const supabase = this.getClient()
    const { data, error } = await supabase.from('check_ins').select('*').eq('goal_id', goalId)
    if (error) throw error
    return data || []
  }

  // 打卡并更新进度
  async create(checkInData: NewCheckIn): Promise<{ checkIn: CheckIn; goal: any; completed: boolean; streakReset: boolean; graceRecovery?: boolean; recoveryType?: string | null; rewardApplied?: string | null }> {
    const supabase = this.getClient()
    
    // 自动添加今天的日期（YYYY-MM-DD格式）
    const today = new Date().toISOString().split('T')[0]
    const date = checkInData.date || today
    
    // 检查是否已存在同一天的打卡记录
    const existing = await this.findByDate(date)
    const duplicate = existing.find(c => c.goal_id === checkInData.goal_id)
    
    if (duplicate) {
      console.log('[CheckInsService] 今日已打卡，返回已有记录:', duplicate)
      const goal = await this.goalsService.findById(checkInData.goal_id!)
      return { checkIn: duplicate, goal, completed: goal?.status === 'completed', streakReset: false }
    }

    const now = new Date().toISOString()
    
    // 获取目标名称
    console.log('[CheckInsService] 查找目标 ID:', checkInData.goal_id)
    const goalInfo = await this.goalsService.findById(checkInData.goal_id!)
    console.log('[CheckInsService] 目标信息:', goalInfo?.name)
    if (!goalInfo) {
      throw new Error('目标不存在')
    }
    
    console.log('[CheckInsService] 正在插入打卡记录:', { goal_id: checkInData.goal_id, date })

    const { data: result, error } = await supabase.from('check_ins').insert({
      goal_id: checkInData.goal_id!,
      date: date,
      created_at: now
    }).select().single()

    if (error) throw error
    
    // 更新目标的进度（累计天数 + 连续天数 + 断签策略）
    const { goal, completed, streakReset, graceRecovery, recoveryType, rewardApplied } = await this.goalsService.updateProgressAfterCheckIn(checkInData.goal_id)
    
    // 如果目标完成，收获果实
    if (completed && goal) {
      console.log('[CheckInsService] 目标完成！收获果实:', goal.name)
      await this.fruitsService.harvestFruit({
        goalId: goal.id,
        goalName: goal.name,
        seedType: goal.seed_type,
        targetDays: goal.target_days,
        cycleCount: goal.cycle_count
      })
    }

    console.log('[CheckInsService] 打卡成功:', {
      goal: goal?.name,
      completedDays: goal?.completed_days,
      streakDays: goal?.streak_days,
      totalCheckins: goal?.total_checkins,
      completed,
      streakReset,
      graceRecovery,
      recoveryType,
      rewardApplied
    })

    return { checkIn: result, goal, completed, streakReset, graceRecovery, recoveryType, rewardApplied }
  }

  // 计算全局连续打卡天数（所有目标合计）
  async calculateGlobalStreak(): Promise<number> {
    const supabase = this.getClient()
    const { data: allCheckIns, error } = await supabase
      .from('check_ins')
      .select('date')
      .order('date', { ascending: false })
    
    if (error) throw error
    if (!allCheckIns || allCheckIns.length === 0) return 0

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
    const supabase = this.getClient()
    
    // 总打卡数
    const { count: totalCheckIns, error: countError } = await supabase
      .from('check_ins')
      .select('*', { count: 'exact', head: true })
    
    if (countError) throw countError
    
    const streakDays = await this.calculateGlobalStreak()
    
    // 最多打卡的目标
    const { data: groupedData, error: groupError } = await supabase
      .from('check_ins')
      .select('goal_id, goal_name')
    
    if (groupError) throw groupError
    
    // 手动计算每个目标的打卡次数
    const goalCounts: Record<number, { name: string; count: number }> = {}
    for (const checkIn of groupedData || []) {
      if (!goalCounts[checkIn.goal_id]) {
        goalCounts[checkIn.goal_id] = { name: checkIn.goal_name || '', count: 0 }
      }
      goalCounts[checkIn.goal_id].count++
    }
    
    // 找出打卡最多的目标
    let mostCheckedGoal: string | null = null
    let maxCount = 0
    for (const goalId in goalCounts) {
      if (goalCounts[goalId].count > maxCount) {
        maxCount = goalCounts[goalId].count
        mostCheckedGoal = goalCounts[goalId].name
      }
    }
    
    return {
      totalCheckIns: totalCheckIns || 0,
      streakDays,
      mostCheckedGoal
    }
  }
}