import { prisma } from './db'

export function percent(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0
}

export async function getCourseProgress(userId: string) {
  const [done, total] = await Promise.all([
    prisma.checkpointCompletion.count({ where: { userId } }),
    prisma.topic.count(),
  ])
  return { done, total, percent: percent(done, total) }
}

export async function getCompletedTopicIds(userId: string): Promise<Set<string>> {
  const rows = await prisma.checkpointCompletion.findMany({
    where: { userId },
    select: { topicId: true },
  })
  return new Set(rows.map((r) => r.topicId))
}

export async function getModuleProgressMap(userId: string) {
  const modules = await prisma.module.findMany({
    select: { id: true, _count: { select: { topics: true } } },
  })
  const completed = await prisma.checkpointCompletion.findMany({
    where: { userId },
    select: { topic: { select: { moduleId: true } } },
  })
  const doneByModule = new Map<string, number>()
  for (const c of completed) {
    const k = c.topic.moduleId
    doneByModule.set(k, (doneByModule.get(k) ?? 0) + 1)
  }
  const map = new Map<string, { done: number; total: number; percent: number }>()
  for (const m of modules) {
    const done = doneByModule.get(m.id) ?? 0
    const total = m._count.topics
    map.set(m.id, { done, total, percent: percent(done, total) })
  }
  return map
}

export async function getNextTopic(userId: string) {
  const completedIds = await getCompletedTopicIds(userId)
  const next = await prisma.topic.findFirst({
    where: { id: { notIn: [...completedIds] } },
    orderBy: { order: 'asc' },
    select: { slug: true, title: true, weeks: true },
  })
  return next
}

export async function setCheckpoint(userId: string, topicId: string, completed: boolean) {
  if (completed) {
    await prisma.checkpointCompletion.upsert({
      where: { userId_topicId: { userId, topicId } },
      create: { userId, topicId },
      update: {},
    })
  } else {
    await prisma.checkpointCompletion.deleteMany({ where: { userId, topicId } })
  }
  return { completed }
}
