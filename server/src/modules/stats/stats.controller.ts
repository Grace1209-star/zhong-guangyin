import { Controller, Get } from '@nestjs/common'
import { StatsService } from './stats.service'

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('overview')
  async getOverview() {
    console.log('[StatsController] GET /api/stats/overview')
    const stats = await this.statsService.getOverview()
    console.log('[StatsController] 统计数据:', stats)
    return {
      code: 200,
      msg: 'success',
      data: stats
    }
  }

  @Get('goals-progress')
  async getGoalsProgress() {
    console.log('[StatsController] GET /api/stats/goals-progress')
    const progress = await this.statsService.getGoalsProgress()
    console.log('[StatsController] 目标进度:', progress)
    return {
      code: 200,
      msg: 'success',
      data: progress
    }
  }
}