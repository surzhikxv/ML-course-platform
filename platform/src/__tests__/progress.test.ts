import { describe, it, expect, beforeAll } from 'vitest'
import { prisma } from '@/lib/db'
import { getCourseProgress, setCheckpoint, percent } from '@/lib/progress'

describe('percent()', () => {
  it('rounds', () => {
    expect(percent(1, 72)).toBe(1)
    expect(percent(36, 72)).toBe(50)
    expect(percent(0, 0)).toBe(0)
  })
})

describe('progress (integration, requires seeded db)', () => {
  let userId = ''
  let topicId = ''
  beforeAll(async () => {
    const u = await prisma.user.findUnique({ where: { email: 'boris@demo.local' } })
    userId = u!.id
    const t = await prisma.topic.findFirst({ where: { order: 20 } })
    topicId = t!.id
  })

  it('course total is 72', async () => {
    const p = await getCourseProgress(userId)
    expect(p.total).toBe(72)
  })

  it('setCheckpoint is idempotent (marking twice = one completion)', async () => {
    await setCheckpoint(userId, topicId, true)
    await setCheckpoint(userId, topicId, true)
    const count = await prisma.checkpointCompletion.count({ where: { userId, topicId } })
    expect(count).toBe(1)
    const r = await setCheckpoint(userId, topicId, false)
    expect(r.completed).toBe(false)
    const after = await prisma.checkpointCompletion.count({ where: { userId, topicId } })
    expect(after).toBe(0)
  })
})
