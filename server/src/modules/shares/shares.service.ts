import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'

@Injectable()
export class SharesService {
  private getClient() {
    return getSupabaseClient()
  }

  async findAll() {
    const supabase = this.getClient()
    const { data, error } = await supabase.from('shares').select('*').order('created_at', { ascending: false }).limit(50)
    if (error) throw error
    return data?.map(s => ({
      id: s.id,
      content: s.content,
      author: s.author,
      goalId: s.goal_id,
      goalName: s.goal_name,
      likes: s.likes,
      createdAt: s.created_at
    })) || []
  }

  async create(data: { content: string; author: string; goalId?: number; goalName?: string }) {
    const supabase = this.getClient()
    const { data: result, error } = await supabase.from('shares').insert({
      content: data.content,
      author: data.author,
      goal_id: data.goalId,
      goal_name: data.goalName,
      likes: 0,
      created_at: new Date().toISOString()
    }).select().single()
    if (error) throw error
    return {
      id: result.id,
      content: result.content,
      author: result.author,
      goalId: result.goal_id,
      goalName: result.goal_name,
      likes: result.likes,
      createdAt: result.created_at
    }
  }

  async like(id: number) {
    const supabase = this.getClient()
    // 先获取当前点赞数
    const { data: current, error: fetchError } = await supabase.from('shares').select('likes').eq('id', id).single()
    if (fetchError || !current) {
      throw new Error('分享不存在')
    }
    // 更新点赞数
    const newLikes = current.likes + 1
    const { data: result, error } = await supabase.from('shares').update({ likes: newLikes }).eq('id', id).select().single()
    if (error) throw error
    return {
      id: result.id,
      content: result.content,
      author: result.author,
      goalId: result.goal_id,
      goalName: result.goal_name,
      likes: result.likes,
      createdAt: result.created_at
    }
  }
}