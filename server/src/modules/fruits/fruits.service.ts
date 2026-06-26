import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'

@Injectable()
export class FruitsService {
  private getClient() {
    return getSupabaseClient()
  }

  // 获取所有收获的果实（藏品柜）
  async getAllFruits() {
    const supabase = this.getClient()
    const { data: allFruits, error } = await supabase.from('fruits').select('*').order('created_at', { ascending: false })
    
    if (error) throw error
    
    return {
      total: allFruits?.length || 0,
      fruits: allFruits?.map(f => ({
        id: f.id,
        goalId: f.goal_id,
        goalName: f.goal_name,
        seedType: f.seed_type,
        targetDays: f.target_days,
        completedAt: f.completed_at,
        cycleCount: f.cycle_count,
        createdAt: f.created_at
      })) || []
    }
  }

  // 收获果实
  async harvestFruit(data: { goalId: number; goalName: string; seedType: string; targetDays: number; cycleCount: number }) {
    const supabase = this.getClient()
    const now = new Date().toISOString()
    
    const { data: result, error } = await supabase.from('fruits').insert({
      goal_id: data.goalId,
      goal_name: data.goalName,
      seed_type: data.seedType,
      target_days: data.targetDays,
      completed_at: now,
      cycle_count: data.cycleCount,
      created_at: now
    }).select().single()

    if (error) throw error

    return {
      success: true,
      fruit: {
        id: result.id,
        goalId: result.goal_id,
        goalName: result.goal_name,
        seedType: result.seed_type,
        targetDays: result.target_days,
        completedAt: result.completed_at,
        cycleCount: result.cycle_count
      }
    }
  }

  // 获取某个目标的果实记录（多次收获）
  async getFruitsByGoal(goalId: number) {
    const supabase = this.getClient()
    const { data: goalFruits, error } = await supabase.from('fruits').select('*').eq('goal_id', goalId).order('completed_at', { ascending: false })
    
    if (error) throw error
    
    return {
      goalId,
      harvestCount: goalFruits?.length || 0,
      fruits: goalFruits?.map(f => ({
        id: f.id,
        completedAt: f.completed_at,
        cycleCount: f.cycle_count,
        targetDays: f.target_days
      })) || []
    }
  }
}