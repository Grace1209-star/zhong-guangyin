import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'
import type { Goal, NewGoal } from '@/storage/database/shared/schema'

@Injectable()
export class GoalsService {
  private getClient() {
    return getSupabaseClient()
  }

  async findAll(): Promise<Goal[]> {
    const supabase = this.getClient()
    const { data, error } = await supabase.from('goals').select('*')
    if (error) throw error
    return data || []
  }

  async findById(id: number): Promise<Goal | null> {
    const supabase = this.getClient()
    const { data, error } = await supabase.from('goals').select('*').eq('id', id).single()
    if (error) return null
    return data
  }

  async create(goalData: NewGoal): Promise<Goal> {
    const supabase = this.getClient()
    const now = new Date().toISOString()
    const { data, error } = await supabase.from('goals').insert({
      ...goalData,
      status: 'active', // 新创建的目标状态为 active
      completed_days: 0, // 初始累计天数为 0
      streak_days: 0, // 初始连续天数为 0
      start_date: now,
      created_at: now,
      updated_at: now
    }).select().single()
    if (error) throw error
    console.log('[GoalsService] 创建目标成功, status:', data?.status)
    return data
  }

  async update(id: number, goalData: Partial<NewGoal>): Promise<Goal | null> {
    const supabase = this.getClient()
    const now = new Date().toISOString()
    const { data, error } = await supabase.from('goals').update({
      ...goalData,
      updated_at: now
    }).eq('id', id).select().single()
    if (error) return null
    return data
  }

  async delete(id: number): Promise<void> {
    const supabase = this.getClient()
    const { error } = await supabase.from('goals').delete().eq('id', id)
    if (error) throw error
  }

  // 打卡后更新目标进度（累计天数 + 连续天数）
  async updateProgressAfterCheckIn(id: number): Promise<{ goal: Goal; completed: boolean; streakReset: boolean }> {
    const goal = await this.findById(id)
    if (!goal) throw new Error('Goal not found')

    const supabase = this.getClient()
    const now = new Date()
    const today = now.toISOString().split('T')[0]

    // 获取该目标的所有打卡记录，按日期排序
    const { data: allCheckIns, error } = await supabase
      .from('check_ins')
      .select('date')
      .eq('goal_id', id)
      .order('date', { ascending: false })

    if (error) throw error

    // 计算新的累计打卡次数
    const newTotalCheckins = allCheckIns?.length || 0

    // 计算连续打卡天数
    const uniqueDates = [...new Set(allCheckIns?.map(c => c.date) || [])].sort().reverse()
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
    const streakReset = goal.streak_days > 0 && newStreakDays < goal.streak_days

    // 计算新的完成天数（累计有效打卡）
    const newCompletedDays = Math.min(newTotalCheckins, goal.target_days)

    // 判断是否完成目标
    const completed = newCompletedDays >= goal.target_days

    // 更新目标
    const { data: updatedGoal, error: updateError } = await supabase
      .from('goals')
      .update({
        total_checkins: newTotalCheckins,
        completed_days: newCompletedDays,
        streak_days: newStreakDays,
        status: completed ? 'completed' : 'active',
        updated_at: now.toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (updateError) throw updateError

    return { 
      goal: updatedGoal, 
      completed,
      streakReset 
    }
  }

  // 轮回种植：完成后重新开始新一轮
  async restartGoal(id: number, newTargetDays?: number): Promise<Goal> {
    const goal = await this.findById(id)
    if (!goal) throw new Error('Goal not found')

    const supabase = this.getClient()
    const now = new Date().toISOString()
    const newCycleCount = goal.cycle_count + 1
    const targetDays = newTargetDays || goal.target_days

    const { data, error } = await supabase
      .from('goals')
      .update({
        target_days: targetDays,
        completed_days: 0,
        total_checkins: 0,
        streak_days: 0,
        cycle_count: newCycleCount,
        status: 'active',
        start_date: now,
        updated_at: now
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  // 获取目标的进度百分比
  getProgressPercent(goal: Goal): number {
    if (goal.target_days === 0) return 0
    return Math.min(100, Math.round((goal.completed_days / goal.target_days) * 100))
  }
}