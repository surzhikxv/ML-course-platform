'use server'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { topicEditSchema, moduleEditSchema } from '@/lib/validators'
import {
  guidedPriceSchema,
  campaignCreateSchema,
  campaignUpdateSchema,
  promoCreateSchema,
  promoUpdateSchema,
  cohortSaveSchema,
  setActiveSchema,
  applicationStatusSchema,
  applicationNoteSchema,
} from '@/lib/admin-validators'
import { importCourse } from '@/lib/import'

export async function setStudentActiveAction(input: { userId: string; isActive: boolean }) {
  await requireAdmin()
  const { userId, isActive } = z.object({ userId: z.string().min(1), isActive: z.boolean() }).parse(input)
  // Только ученики: нельзя (де)активировать администратора — иначе можно залочить себя/админку.
  const res = await prisma.user.updateMany({ where: { id: userId, role: 'STUDENT' }, data: { isActive } })
  if (res.count === 0) throw new Error('Ученик не найден (или это не ученик)')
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
  // Путь к course.md: env COURSE_MD_PATH (в контейнере = /course.md) или ../course.md (локально).
  const path = process.env.COURSE_MD_PATH ?? join(process.cwd(), '..', 'course.md')
  const md = readFileSync(path, 'utf8')
  const res = await importCourse(md)
  revalidatePath('/admin/content')
  return res
}

// --- Продажи: тарифы / кампании / промокоды / поток ---

/** '2026-07-31T23:59' | ISO → Date (в таймзоне сервера); пусто → null. */
function parseDateOrNull(v: string | null | undefined): Date | null {
  if (!v || v.trim() === '') return null
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) throw new Error('Некорректная дата')
  return d
}

function revalidateSales() {
  revalidatePath('/') // лендинг (revalidate 60)
  revalidatePath('/admin/sales')
  revalidatePath('/admin')
}

export async function updateGuidedPriceAction(input: unknown) {
  await requireAdmin()
  const { priceRub } = guidedPriceSchema.parse(input)
  await prisma.tier.upsert({
    where: { id: 'guided' },
    update: { priceRub },
    create: { id: 'guided', title: 'С сопровождением', priceRub, sort: 1, active: true },
  })
  revalidateSales()
  return { ok: true as const }
}

export async function createCampaignAction(input: unknown) {
  await requireAdmin()
  const d = campaignCreateSchema.parse(input)
  await prisma.discountCampaign.create({
    data: {
      name: d.name,
      percentOff: d.percentOff,
      startsAt: parseDateOrNull(d.startsAt),
      endsAt: parseDateOrNull(d.endsAt)!,
      active: d.active ?? true,
    },
  })
  revalidateSales()
  return { ok: true as const }
}

export async function updateCampaignAction(input: unknown) {
  await requireAdmin()
  const d = campaignUpdateSchema.parse(input)
  await prisma.discountCampaign.update({
    where: { id: d.id },
    data: {
      name: d.name,
      percentOff: d.percentOff,
      startsAt: parseDateOrNull(d.startsAt),
      endsAt: parseDateOrNull(d.endsAt)!,
      active: d.active ?? true,
    },
  })
  revalidateSales()
  return { ok: true as const }
}

export async function setCampaignActiveAction(input: unknown) {
  await requireAdmin()
  const { id, active } = setActiveSchema.parse(input)
  await prisma.discountCampaign.update({ where: { id }, data: { active } })
  revalidateSales()
  return { ok: true as const }
}

export async function createPromoAction(input: unknown) {
  await requireAdmin()
  const d = promoCreateSchema.parse(input)
  await prisma.promoCode.create({
    data: {
      code: d.code.toUpperCase(),
      percentOff: d.percentOff,
      maxUses: d.maxUses ?? null,
      expiresAt: parseDateOrNull(d.expiresAt),
      active: d.active ?? true,
      note: d.note ?? null,
    },
  })
  revalidateSales()
  return { ok: true as const }
}

export async function updatePromoAction(input: unknown) {
  await requireAdmin()
  const d = promoUpdateSchema.parse(input)
  await prisma.promoCode.update({
    where: { id: d.id },
    data: {
      code: d.code.toUpperCase(),
      percentOff: d.percentOff,
      maxUses: d.maxUses ?? null,
      expiresAt: parseDateOrNull(d.expiresAt),
      active: d.active ?? true,
      note: d.note ?? null,
    },
  })
  revalidateSales()
  return { ok: true as const }
}

export async function setPromoActiveAction(input: unknown) {
  await requireAdmin()
  const { id, active } = setActiveSchema.parse(input)
  await prisma.promoCode.update({ where: { id }, data: { active } })
  revalidateSales()
  return { ok: true as const }
}

export async function saveCohortAction(input: unknown) {
  await requireAdmin()
  const d = cohortSaveSchema.parse(input)
  const startsAt = parseDateOrNull(d.startsAt)!
  const active = d.active ?? true
  await prisma.$transaction(async (tx) => {
    const saved = d.id
      ? await tx.cohort.update({
          where: { id: d.id },
          data: { title: d.title, startsAt, seatsTotal: d.seatsTotal, active },
        })
      : await tx.cohort.create({ data: { title: d.title, startsAt, seatsTotal: d.seatsTotal, active } })
    // Активным считается один поток — гасим остальные.
    if (active) {
      await tx.cohort.updateMany({ where: { id: { not: saved.id }, active: true }, data: { active: false } })
    }
  })
  revalidateSales()
  return { ok: true as const }
}

// --- Заявки ---

function revalidateApplications() {
  revalidatePath('/admin/applications')
  revalidatePath('/admin')
  revalidatePath('/') // смена статуса меняет число свободных мест на лендинге
}

export async function setApplicationStatusAction(input: unknown) {
  await requireAdmin()
  const { id, status } = applicationStatusSchema.parse(input)
  await prisma.application.update({ where: { id }, data: { status } })
  revalidateApplications()
  return { ok: true as const }
}

export async function updateApplicationNoteAction(input: unknown) {
  await requireAdmin()
  const { id, adminNote } = applicationNoteSchema.parse(input)
  await prisma.application.update({ where: { id }, data: { adminNote: adminNote ?? null } })
  revalidatePath('/admin/applications')
  return { ok: true as const }
}
