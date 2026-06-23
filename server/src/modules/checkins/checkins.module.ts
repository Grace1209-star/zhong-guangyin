import { Module } from '@nestjs/common'
import { CheckInsController } from './checkins.controller'
import { CheckInsService } from './checkins.service'
import { GoalsModule } from '@/modules/goals/goals.module'

@Module({
  imports: [GoalsModule],
  controllers: [CheckInsController],
  providers: [CheckInsService],
  exports: [CheckInsService]
})
export class CheckInsModule {}