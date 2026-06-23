import { Controller, Get, Post, Body, Param } from '@nestjs/common'
import { SharesService } from './shares.service'

@Controller('shares')
export class SharesController {
  constructor(private readonly sharesService: SharesService) {}

  @Get()
  async findAll() {
    const shares = await this.sharesService.findAll()
    return { code: 200, msg: 'success', data: shares }
  }

  @Post()
  async create(@Body() body: { content: string; author?: string; goalId?: number; goalName?: string }) {
    const share = await this.sharesService.create({
      content: body.content,
      author: body.author || '匿名用户',
      goalId: body.goalId,
      goalName: body.goalName
    })
    return { code: 200, msg: 'success', data: share }
  }

  @Post(':id/like')
  async like(@Param('id') id: string) {
    const share = await this.sharesService.like(Number(id))
    return { code: 200, msg: 'success', data: share }
  }
}