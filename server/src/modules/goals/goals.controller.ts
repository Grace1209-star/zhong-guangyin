import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common'
import { GoalsService } from './goals.service'
import type { NewGoal } from '@/storage/database/shared/schema'
import { SEED_TYPES } from '@/storage/database/shared/schema'

@Controller('goals')
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  @Get('seeds')
  async getSeedTypes() {
    console.log('[GoalsController] GET /api/goals/seeds')
    return {
      code: 200,
      msg: 'success',
      data: SEED_TYPES.map((seed) => ({
        id: seed.value,
        value: seed.value,
        label: seed.label,
        emoji: seed.emoji,
        color: seed.color
      }))
    }
  }

  @Get()
  async getAllGoals() {
    console.log('[GoalsController] GET /api/goals')
    const goals = await this.goalsService.findAll()
    console.log('[GoalsController] 返回目标列表:', goals)
    return {
      code: 200,
      msg: 'success',
      data: goals
    }
  }

  @Get(':id')
  async getGoalById(@Param('id') id: string) {
    console.log('[GoalsController] GET /api/goals/' + id)
    const goal = await this.goalsService.findById(Number(id))
    console.log('[GoalsController] 返回目标详情:', goal)
    return {
      code: 200,
      msg: 'success',
      data: goal
    }
  }

  @Post()
  async createGoal(@Body() body: any) {
    console.log('[GoalsController] POST /api/goals, body:', body)
    // 将前端 camelCase 字段转换为数据库 snake_case
    const dbData = {
      name: body.name,
      description: body.description,
      category: body.category,
      seed_type: body.seedType || body.seed_type || 'apple',
      difficulty: body.difficulty || body.difficulty || 'medium',
      target_days: body.targetDays || body.target_days || 21,
      user_id: body.user_id || 'default_user'
    }
    const goal = await this.goalsService.create(dbData)
    console.log('[GoalsController] 创建目标成功:', goal)
    return {
      code: 200,
      msg: 'success',
      data: goal
    }
  }

  @Put(':id')
  async updateGoal(@Param('id') id: string, @Body() body: Partial<NewGoal>) {
    console.log('[GoalsController] PUT /api/goals/' + id + ', body:', body)
    const goal = await this.goalsService.update(Number(id), body)
    console.log('[GoalsController] 更新目标成功:', goal)
    return {
      code: 200,
      msg: 'success',
      data: goal
    }
  }

  @Delete(':id')
  async deleteGoal(@Param('id') id: string) {
    console.log('[GoalsController] DELETE /api/goals/' + id)
    await this.goalsService.delete(Number(id))
    console.log('[GoalsController] 删除目标成功')
    return {
      code: 200,
      msg: 'success',
      data: null
    }
  }
}