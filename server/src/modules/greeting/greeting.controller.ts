import { Controller, Get, Query } from '@nestjs/common'
import { GreetingService } from './greeting.service'

@Controller('greeting')
export class GreetingController {
  constructor(private readonly greetingService: GreetingService) {}

  @Get('daily')
  async getDailyGreeting(@Query('username') username?: string) {
    const greeting = await this.greetingService.getDailyGreeting(username)
    return { code: 200, msg: 'success', data: greeting }
  }

  @Get('weather')
  async getWeatherTip() {
    const tip = await this.greetingService.getWeatherTip()
    return { code: 200, msg: 'success', data: tip }
  }
}