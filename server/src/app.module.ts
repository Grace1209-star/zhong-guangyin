import { Module } from '@nestjs/common'
import { AppController } from '@/app.controller'
import { AppService } from '@/app.service'
import { GoalsModule } from '@/modules/goals/goals.module'
import { CheckInsModule } from '@/modules/checkins/checkins.module'
import { AiModule } from '@/modules/ai/ai.module'
import { StatsModule } from '@/modules/stats/stats.module'
import { SharesModule } from '@/modules/shares/shares.module'
import { GreetingModule } from '@/modules/greeting/greeting.module'
import { FruitsModule } from '@/modules/fruits/fruits.module'

@Module({
  imports: [GoalsModule, CheckInsModule, AiModule, StatsModule, SharesModule, GreetingModule, FruitsModule],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}