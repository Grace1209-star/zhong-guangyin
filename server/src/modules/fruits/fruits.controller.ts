import { Controller, Get, Post, Param, Body } from '@nestjs/common'
import { FruitsService } from './fruits.service'

@Controller('fruits')
export class FruitsController {
  constructor(private readonly fruitsService: FruitsService) {}

  // 获取果实收集库（藏品柜）
  @Get()
  async getAllFruits() {
    return this.fruitsService.getAllFruits()
  }

  // 收获果实（目标完成时调用）
  @Post()
  async harvestFruit(@Body() body: { goalId: number; goalName: string; seedType: string; targetDays: number; cycleCount: number }) {
    return this.fruitsService.harvestFruit(body)
  }

  // 获取某个目标的果实记录
  @Get('goal/:goalId')
  async getFruitsByGoal(@Param('goalId') goalId: string) {
    return this.fruitsService.getFruitsByGoal(Number(goalId))
  }
}