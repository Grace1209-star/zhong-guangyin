import { Controller, Get, Query } from '@nestjs/common'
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

  @Get('heatmap')
  async getHeatmap(@Query('months') months?: string) {
    console.log('[StatsController] GET /api/stats/heatmap?months=' + (months || '12'))
    const monthsNum = Math.max(1, Math.min(24, parseInt(months || '12', 10) || 12))
    const heatmap = await this.statsService.getHeatmapData(monthsNum)
    console.log('[StatsController] 热力图数据天数:', Object.keys(heatmap).length)
    return {
      code: 200,
      msg: 'success',
      data: { heatmap }
    }
  }
}