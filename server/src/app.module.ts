import { Module } from '@nestjs/common'
import { AppController } from '@/app.controller'
import { AppService } from '@/app.service'
import { GoalsModule } from '@/modules/goals/goals.module'
import { CheckInsModule } from '@/modules/checkins/checkins.module'
import { StatsModule } from '@/modules/stats/stats.module'
import { SharesModule } from '@/modules/shares/shares.module'
import { GreetingModule } from '@/modules/greeting/greeting.module'
import { FruitsModule } from '@/modules/fruits/fruits.module'
import { PosterModule } from '@/modules/poster/poster.module'

@Module({
  imports: [GoalsModule, CheckInsModule, StatsModule, SharesModule, GreetingModule, FruitsModule, PosterModule],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}