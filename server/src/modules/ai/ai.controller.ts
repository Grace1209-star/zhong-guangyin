import { Controller, Get, Post, Body } from '@nestjs/common'
import { AiService, MessageRecord } from './ai.service'

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('messages')
  async getMessages(): Promise<{ code: number; msg: string; data: MessageRecord[] }> {
    console.log('[AiController] GET /api/ai/messages')
    const messages = await this.aiService.getMessages()
    console.log('[AiController] 返回历史消息:', messages)
    return {
      code: 200,
      msg: 'success',
      data: messages
    }
  }

  @Post('chat')
  async chat(@Body() body: { message: string; stats?: any }) {
    console.log('[AiController] POST /api/ai/chat, body:', body)
    const reply = await this.aiService.generateReply(body.message, body.stats)
    console.log('[AiController] AI回复:', reply)
    return {
      code: 200,
      msg: 'success',
      data: { reply }
    }
  }
}