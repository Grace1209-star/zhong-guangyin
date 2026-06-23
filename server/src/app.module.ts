import { Module } from '@nestjs/common'
import { AppController } from '@/app.controller'
import { AppService } from '@/app.service'
import { GoalsModule } from '@/modules/goals/goals.module'
import { CheckInsModule } from '@/modules/checkins/checkins.module'
import { AiModule } from '@/modules/ai/ai.module'
import { StatsModule } from '@/modules/stats/stats.module'

@Module({
  imports: [GoalsModule, CheckInsModule, AiModule, StatsModule],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}