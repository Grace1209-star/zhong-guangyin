import { Injectable } from '@nestjs/common'
import { db } from '../../db'
import { fruits } from '../../db/schema'
import { eq } from 'drizzle-orm'

@Injectable()
export class FruitsService {
  // 获取所有收获的果实（藏品柜）
  async getAllFruits() {
    const allFruits = db.select().from(fruits).all()
    
    return {
      total: allFruits.length,
      fruits: allFruits.map(f => ({
        id: f.id,
        goalId: f.goalId,
        goalName: f.goalName,
        seedType: f.seedType,
        targetDays: f.targetDays,
        completedAt: f.completedAt,
        cycleCount: f.cycleCount,
        createdAt: f.createdAt
      }))
    }
  }

  // 收获果实
  async harvestFruit(data: { goalId: number; goalName: string; seedType: string; targetDays: number; cycleCount: number }) {
    const now = new Date().toISOString()
    
    const result = db.insert(fruits).values({
      goalId: data.goalId,
      goalName: data.goalName,
      seedType: data.seedType,
      targetDays: data.targetDays,
      completedAt: now,
      cycleCount: data.cycleCount,
      createdAt: now
    }).returning().get()

    return {
      success: true,
      fruit: {
        id: result.id,
        goalId: result.goalId,
        goalName: result.goalName,
        seedType: result.seedType,
        targetDays: result.targetDays,
        completedAt: result.completedAt,
        cycleCount: result.cycleCount
      }
    }
  }

  // 获取某个目标的果实记录（多次收获）
  async getFruitsByGoal(goalId: number) {
    const goalFruits = db.select().from(fruits).where(eq(fruits.goalId, goalId)).all()
    
    return {
      goalId,
      harvestCount: goalFruits.length,
      fruits: goalFruits.map(f => ({
        id: f.id,
        completedAt: f.completedAt,
        cycleCount: f.cycleCount,
        targetDays: f.targetDays
      }))
    }
  }
}