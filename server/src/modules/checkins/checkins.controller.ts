import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { CheckInsService } from './checkins.service'
import type { NewCheckIn } from '@/storage/database/shared/schema'

@Controller('checkins')
export class CheckInsController {
  constructor(private readonly checkInsService: CheckInsService) {}

  @Get()
  async getAllCheckIns(@Query('limit') limit?: string) {
    console.log('[CheckInsController] GET /api/checkins')
    const checkIns = await this.checkInsService.findAll(limit ? Number(limit) : undefined)
    console.log('[CheckInsController] 返回打卡记录:', checkIns)
    return {
      code: 200,
      msg: 'success',
      data: checkIns
    }
  }

  @Get('streak')
  async getStreak() {
    console.log('[CheckInsController] GET /api/checkins/streak')
    const streak = await this.checkInsService.calculateStreak()
    console.log('[CheckInsController] 连续打卡天数:', streak)
    return {
      code: 200,
      msg: 'success',
      data: { streak }
    }
  }

  @Get('stats')
  async getStats() {
    console.log('[CheckInsController] GET /api/checkins/stats')
    const stats = await this.checkInsService.getStats()
    console.log('[CheckInsController] 打卡统计:', stats)
    return {
      code: 200,
      msg: 'success',
      data: stats
    }
  }

  @Post()
  async createCheckIn(@Body() body: NewCheckIn) {
    console.log('[CheckInsController] POST /api/checkins, body:', body)
    try {
      const checkIn = await this.checkInsService.create(body)
      console.log('[CheckInsController] 打卡成功:', checkIn)
      return {
        code: 200,
        msg: 'success',
        data: checkIn
      }
    } catch (error) {
      console.error('[CheckInsController] 打卡失败:', error)
      throw error
    }
  }
}