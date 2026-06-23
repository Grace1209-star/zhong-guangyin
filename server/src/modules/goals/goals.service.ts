import { Injectable } from '@nestjs/common'
import { db } from '@/db'
import { goals } from '@/db/schema'
import { eq } from 'drizzle-orm'
import type { NewGoal, Goal } from '@/db/schema'

@Injectable()
export class GoalsService {
  async findAll(): Promise<Goal[]> {
    return await db.select().from(goals)
  }

  async findById(id: number): Promise<Goal | undefined> {
    const result = await db.select().from(goals).where(eq(goals.id, id))
    return result[0]
  }

  async create(goalData: NewGoal): Promise<Goal> {
    const now = new Date().toISOString()
    const result = await db.insert(goals).values({
      ...goalData,
      startDate: now,
      createdAt: now,
      updatedAt: now
    }).returning()
    return result[0]
  }

  async update(id: number, goalData: Partial<NewGoal>): Promise<Goal | undefined> {
    const now = new Date().toISOString()
    const result = await db.update(goals)
      .set({
        ...goalData,
        updatedAt: now
      })
      .where(eq(goals.id, id))
      .returning()
    return result[0]
  }

  async delete(id: number): Promise<void> {
    await db.delete(goals).where(eq(goals.id, id))
  }

  async incrementCompletedDays(id: number): Promise<Goal | undefined> {
    const goal = await this.findById(id)
    if (!goal) return undefined
    
    const newCompletedDays = goal.completedDays + 1
    const now = new Date().toISOString()
    
    // 如果完成天数达到目标天数，自动标记为完成
    const newStatus = newCompletedDays >= goal.targetDays ? 'completed' : 'active'
    
    const result = await db.update(goals)
      .set({
        completedDays: newCompletedDays,
        status: newStatus,
        updatedAt: now
      })
      .where(eq(goals.id, id))
      .returning()
    return result[0]
  }
}