import { Module } from '@nestjs/common'
import { CheckInsController } from './checkins.controller'
import { CheckInsService } from './checkins.service'
import { GoalsModule } from '@/modules/goals/goals.module'
import { FruitsModule } from '@/modules/fruits/fruits.module'

@Module({
  imports: [GoalsModule, FruitsModule],
  controllers: [CheckInsController],
  providers: [CheckInsService],
  exports: [CheckInsService]
})
export class CheckInsModule {}