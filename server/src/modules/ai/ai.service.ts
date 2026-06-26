import { Injectable } from '@nestjs/common'
import { LLMClient, Config } from 'coze-coding-dev-sdk'
import { getSupabaseClient } from '@/storage/database/supabase-client'

export interface MessageRecord {
  id: number
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

@Injectable()
export class AiService {
  private client: LLMClient
  private messages: MessageRecord[] = []

  constructor() {
    const config = new Config()
    this.client = new LLMClient(config)
  }

  private getClient() {
    return getSupabaseClient()
  }

  async getMessages(): Promise<MessageRecord[]> {
    return this.messages
  }

  async generateReply(userMessage: string, stats?: any): Promise<string> {
    // 构建系统提示词
    const systemPrompt = this.buildSystemPrompt(stats)
    
    // 构建消息历史
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...this.messages.slice(-10).map(m => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content
      })),
      { role: 'user' as const, content: userMessage }
    ]

    // 调用 LLM
    try {
      const response = await this.client.invoke(messages, {
        model: 'doubao-seed-2-0-lite-260215',
        temperature: 0.7
      })
      
      const reply = response.content
      
      // 记录消息
      this.messages.push({
        id: Date.now(),
        role: 'user',
        content: userMessage,
        createdAt: new Date().toISOString()
      })
      this.messages.push({
        id: Date.now() + 1,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString()
      })
      
      return reply
    } catch (error) {
      console.error('[AiService] LLM调用失败:', error)
      return '抱歉，我暂时无法回答这个问题，请稍后再试。'
    }
  }

  private buildSystemPrompt(stats?: any): string {
    let prompt = `你是一个自律养成计划的AI助手，名叫"自律助手"。你的职责是帮助用户培养自律习惯，提供个性化建议和激励。

你的特点：
1. 温暖友好，像一位陪伴的朋友
2. 鼓励用户坚持，但不强迫
3. 提供具体可行的建议
4. 用简洁的语言沟通，避免冗长
5. 善于发现用户的进步，给予肯定

回复风格：
- 语言简洁，一般不超过200字
- 使用温和的语气，如"你做得很好"、"加油"
- 避免使用emoji表情
- 给出具体的行动建议，如"建议你明天早起后先喝一杯水"

`

    // 添加用户数据上下文
    if (stats) {
      prompt += `\n用户当前数据：
- 总打卡次数：${stats.totalCheckIns || 0}次
- 连续打卡天数：${stats.streakDays || 0}天
- 最常打卡目标：${stats.mostCheckedGoal || '无'}

请根据这些数据给出个性化建议。
`
    }

    return prompt
  }

  async analyzeProgress(): Promise<string> {
    // 获取用户目标数据
    const supabase = this.getClient()
    
    const { data: allGoals } = await supabase
      .from('goals')
      .select('*')
    
    const { data: recentCheckIns } = await supabase
      .from('check_ins')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30)

    const stats = {
      totalGoals: allGoals?.length || 0,
      activeGoals: allGoals?.filter(g => g.status === 'active').length || 0,
      completedGoals: allGoals?.filter(g => g.status === 'completed').length || 0,
      recentCheckIns: recentCheckIns?.length || 0
    }

    const prompt = `请分析用户的自律进度数据：
- 总目标数：${stats.totalGoals}
- 进行中目标：${stats.activeGoals}
- 已完成目标：${stats.completedGoals}
- 近30天打卡次数：${stats.recentCheckIns}

给出简短的分析和建议（不超过150字）。`

    try {
      const response = await this.client.invoke([
        { role: 'system', content: '你是一个自律养成助手，擅长分析数据并给出简洁建议。' },
        { role: 'user', content: prompt }
      ], {
        model: 'doubao-seed-2-0-lite-260215',
        temperature: 0.5
      })
      
      return response.content
    } catch (error) {
      console.error('[AiService] 分析失败:', error)
      return '数据分析暂时不可用，请稍后再试。'
    }
  }
}