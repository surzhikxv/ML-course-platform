'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser } from '@/lib/auth-guards'
import { setCheckpoint } from '@/lib/progress'
import { prisma } from '@/lib/db'

const schema = z.object({ topicId: z.string().min(1), completed: z.boolean() })

export async function toggleCheckpointAction(input: { topicId: string; completed: boolean }) {
  const user = await requireUser()
  const { topicId, completed } = schema.parse(input)
  // Владелец гарантирован: пишем только для id пользователя из сессии.
  const topic = await prisma.topic.findUnique({ where: { id: topicId }, select: { slug: true } })
  if (!topic) throw new Error('Тема не найдена')
  await setCheckpoint(user.id, topicId, completed)
  revalidatePath(`/lessons/${topic.slug}`)
  revalidatePath('/dashboard')
  return { completed }
}
