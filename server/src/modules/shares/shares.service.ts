import { Injectable } from '@nestjs/common'
import { db } from '../../db'
import { shares } from '../../db/schema'
import { eq, desc } from 'drizzle-orm'

@Injectable()
export class SharesService {
  async findAll() {
    const result = await db.select().from(shares).orderBy(desc(shares.createdAt)).limit(50)
    return result
  }

  async create(data: { content: string; author: string; goalId?: number; goalName?: string }) {
    const result = await db.insert(shares).values({
      content: data.content,
      author: data.author,
      goalId: data.goalId,
      goalName: data.goalName,
      createdAt: new Date().toISOString()
    }).returning()
    return result[0]
  }

  async like(id: number) {
    const current = await db.select().from(shares).where(eq(shares.id, id))
    if (current.length === 0) {
      throw new Error('分享不存在')
    }
    const newLikes = current[0].likes + 1
    const result = await db.update(shares).set({ likes: newLikes }).where(eq(shares.id, id)).returning()
    return result[0]
  }
}