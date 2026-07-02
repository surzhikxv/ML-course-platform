'use server'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { topicEditSchema, moduleEditSchema } from '@/lib/validators'
import { importCourse } from '@/lib/import'

export async function setStudentActiveAction(input: { userId: string; isActive: boolean }) {
  await requireAdmin()
  const { userId, isActive } = z.object({ userId: z.string().min(1), isActive: z.boolean() }).parse(input)
  await prisma.user.update({ where: { id: userId }, data: { isActive } })
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${userId}`)
}

export async function updateTopicAction(input: unknown) {
  await requireAdmin()
  const data = z.object({ slug: z.string().min(1) }).and(topicEditSchema).parse(input)
  await prisma.topic.update({
    where: { slug: data.slug },
    data: {
      title: data.title,
      theme: data.theme,
      practice: data.practice,
      checkpointText: data.checkpointText,
      resources: data.resources,
    },
  })
  revalidatePath(`/admin/content/${data.slug}`)
  revalidatePath(`/lessons/${data.slug}`)
  return { ok: true }
}

export async function updateModuleAction(input: unknown) {
  await requireAdmin()
  const data = z.object({ slug: z.string().min(1) }).and(moduleEditSchema).parse(input)
  await prisma.module.update({
    where: { slug: data.slug },
    data: {
      title: data.title,
      goal: data.goal,
      artifact: data.artifact,
      intro: data.intro ?? null,
      aiNote: data.aiNote ?? null,
    },
  })
  revalidatePath('/admin/content')
  revalidatePath(`/modules/${data.slug}`)
  return { ok: true }
}

export async function reimportCourseAction() {
  await requireAdmin()
  const md = readFileSync(join(process.cwd(), '..', 'course.md'), 'utf8')
  const res = await importCourse(md)
  revalidatePath('/admin/content')
  return res
}
