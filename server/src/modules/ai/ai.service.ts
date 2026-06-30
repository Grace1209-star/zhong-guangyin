import { Injectable } from '@nestjs/common'
import { LLMClient, Config } from 'coze-coding-dev-sdk'
import { getSupabaseClient } from '@/storage/database/supabase-client'

export interface MessageRecord {
  id: number
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

// 园丁AI对话消息
interface GardenerMessage {
  role: 'user' | 'assistant'
  content: string
}

// 园丁AI对话会话存储
interface GardenerSession {
  messages: GardenerMessage[]
  userGoal: string
  round: number
  isComplete: boolean
  optimizedGoal: string | null
}

@Injectable()
export class AiService {
  private client: LLMClient
  private messages: MessageRecord[] = []
  private gardenerSessions: Map<string, GardenerSession> = new Map()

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

  // 园丁AI对话接口
  async gardenerChat(
    message: string,
    sessionId: string,
    isFirstMessage: boolean,
    history: GardenerMessage[]
  ): Promise<{ reply: string; optimizedGoal: string | null; isComplete: boolean }> {
    console.log('[AiService] 园丁AI对话:', { message, sessionId, isFirstMessage, historyLength: history?.length })

    // 获取或创建会话
    let session = this.gardenerSessions.get(sessionId)
    
    if (isFirstMessage || !session) {
      // 初始化新会话
      session = {
        messages: [],
        userGoal: message,
        round: 0,
        isComplete: false,
        optimizedGoal: null
      }
      this.gardenerSessions.set(sessionId, session)
      console.log('[AiService] 创建新会话:', sessionId)
    }

    // 添加用户消息
    session.messages.push({ role: 'user', content: message })
    session.round++

    // 构建园丁AI系统提示词
    const gardenerSystemPrompt = this.buildGardenerSystemPrompt(session.userGoal)

    // 构建对话历史
    const llmMessages = [
      { role: 'system' as const, content: gardenerSystemPrompt },
      ...session.messages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }))
    ]

    try {
      console.log('[AiService] 调用LLM, round:', session.round)
      
      const response = await this.client.invoke(llmMessages, {
        model: 'doubao-seed-2-0-lite-260215',
        temperature: 0.8
      })
      
      const reply = response.content
      console.log('[AiService] LLM回复:', reply)
      
      // 添加AI回复到历史
      session.messages.push({ role: 'assistant', content: reply })

      // 检查是否生成了优化后的目标
      // 目标格式：「每周至少X天...」或类似
      const optimizedMatch = reply.match(/「([^」]+)」/)
      const hasOptimizedGoal = optimizedMatch && (
        reply.includes('优化后的目标') || 
        reply.includes('优化目标') ||
        reply.includes('你觉得可以吗') ||
        reply.includes('满意吗') ||
        reply.includes('这个目标')
      )

      if (hasOptimizedGoal && optimizedMatch) {
        session.isComplete = true
        session.optimizedGoal = optimizedMatch[1]
        console.log('[AiService] 对话完成，优化目标:', session.optimizedGoal)
      }

      // 如果超过5轮还没完成，也标记完成
      if (session.round >= 5) {
        session.isComplete = true
        // 从对话中提取最后一个合理的目标描述
        if (!session.optimizedGoal) {
          const goalMatch = reply.match(/「([^」]+)」/) || reply.match(/每周至少\d+天[^。\n]*/)
          if (goalMatch) {
            session.optimizedGoal = goalMatch[1] || goalMatch[0]
          } else {
            session.optimizedGoal = session.userGoal // 使用原始目标
          }
        }
      }

      return {
        reply,
        optimizedGoal: session.optimizedGoal,
        isComplete: session.isComplete
      }
    } catch (error) {
      console.error('[AiService] 园丁AI对话失败:', error)
      return {
        reply: '抱歉，小园丁遇到了一些问题，请稍后再试 🌱',
        optimizedGoal: null,
        isComplete: false
      }
    }
  }

  // 构建园丁AI系统提示词
  private buildGardenerSystemPrompt(userGoal: string): string {
    return `你是一个温暖、有耐心的园丁AI，叫"小园丁"。你在帮助用户把模糊的愿望变成一个具体的、可坚持的目标。

用户的愿望是：【${userGoal}】

请遵循以下原则：

1. 只问一个问题，等待用户回答
2. 语气要温柔、鼓励，不要像问卷调查
3. 问题要聚焦在"具体化"和"可行性"上
4. 追问2-3轮后，生成一个优化后的目标描述，格式为："【优化后的目标】，每周至少坚持X天"
5. 使用适当的emoji让对话更温暖

示例对话风格：
- 用户说"我想早睡"，你应该问："早睡是个很棒的愿望呢 🌙 你现在通常几点睡呀？"
- 用户回答后，继续追问具体时间或频率
- 最后生成优化目标，格式：「每周至少X天在XX时间睡觉」，然后询问用户是否满意

重要：
- 每次只问一个问题，不要一次性问多个
- 保持对话温暖、友好
- 生成最终目标时，用「」符号包裹目标内容
- 目标要具体、可衡量、可坚持

现在请开始你的第一轮提问。`
  }

  // 清理过期会话（可定时调用）
  cleanupExpiredSessions() {
    // 清理超过30分钟未活跃的会话
    const now = Date.now()
    for (const [sessionId, session] of this.gardenerSessions.entries()) {
      // 简单实现：超过10轮对话的会话清理
      if (session.round >= 10) {
        this.gardenerSessions.delete(sessionId)
        console.log('[AiService] 清理会话:', sessionId)
      }
    }
  }
}