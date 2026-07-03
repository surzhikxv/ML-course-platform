'use server'
import { revalidatePath } from 'next/cache'
import type { PromoCode } from '@prisma/client'
import { prisma } from '@/lib/db'
import { applySchema } from '@/lib/apply-validators'
import {
  DEFAULT_GUIDED_PRICE,
  RESERVING_STATUSES,
  computeGuidedPrice,
  effectiveCampaignWhere,
} from '@/lib/offer'

// --- Публичные типы (контракт; потребитель — лендинг) ---

export type PromoCheck =
  | { ok: true; percentOff: number; finalPriceRub: number }
  | { ok: false; reason: 'not_found' | 'expired' | 'exhausted' | 'inactive' }

export type ApplyInput = {
  name: string
  contact: string
  comment?: string
  promoCode?: string
  website?: string /* honeypot, должен быть пуст */
}

export type ApplyResult =
  | { ok: true; id: string; priceRub: number; waitlist: boolean }
  | { ok: false; error: string }

/** Базовая цена guided и активная кампания на момент `now`. */
async function readGuidedContext(now: Date) {
  const [guidedTier, campaign] = await Promise.all([
    prisma.tier.findUnique({ where: { id: 'guided' } }),
    prisma.discountCampaign.findFirst({
      where: effectiveCampaignWhere(now),
      orderBy: { endsAt: 'asc' },
    }),
  ])
  return { base: guidedTier?.priceRub ?? DEFAULT_GUIDED_PRICE, campaign }
}

/** Пригоден ли промокод к применению (без учёта расчёта цены). */
function promoUsable(promo: PromoCode, now: Date): boolean {
  if (!promo.active) return false
  if (promo.expiresAt && promo.expiresAt.getTime() <= now.getTime()) return false
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) return false
  return true
}

export async function checkPromo(code: string): Promise<PromoCheck> {
  const normalized = String(code ?? '')
    .trim()
    .toUpperCase()
  if (!normalized) return { ok: false, reason: 'not_found' }

  const promo = await prisma.promoCode.findUnique({ where: { code: normalized } })
  if (!promo) return { ok: false, reason: 'not_found' }
  if (!promo.active) return { ok: false, reason: 'inactive' }

  const now = new Date()
  if (promo.expiresAt && promo.expiresAt.getTime() <= now.getTime()) return { ok: false, reason: 'expired' }
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) return { ok: false, reason: 'exhausted' }

  const { base, campaign } = await readGuidedContext(now)
  // Цена — лучшая из (кампания, промокод), не суммируя.
  const finalPriceRub = computeGuidedPrice(base, campaign, promo)
  return { ok: true, percentOff: promo.percentOff, finalPriceRub }
}

export async function submitApplication(input: ApplyInput): Promise<ApplyResult> {
  // Honeypot: если website заполнен — это бот. Тихо возвращаем ok, ничего не пишем.
  const website = typeof input?.website === 'string' ? input.website.trim() : ''
  if (website !== '') return { ok: true, id: '', priceRub: 0, waitlist: false }

  const parsed = applySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Проверьте поля формы' }
  }
  const data = parsed.data
  const now = new Date()

  const { base, campaign } = await readGuidedContext(now)

  // Кандидат-промокод: валиден на момент проверки (повторно проверим в транзакции).
  let promo: PromoCode | null = null
  if (data.promoCode) {
    const found = await prisma.promoCode.findUnique({ where: { code: data.promoCode.toUpperCase() } })
    if (found && promoUsable(found, now)) promo = found
  }

  const cohort = await prisma.cohort.findFirst({ where: { active: true }, orderBy: { startsAt: 'asc' } })

  let result: { id: string; priceRub: number; waitlist: boolean }
  try {
    result = await prisma.$transaction(async (tx) => {
      // Атомарный инкремент usedCount с повторной проверкой лимита в транзакции.
      let appliedPromo: { id: string; percentOff: number } | null = null
      if (promo) {
        if (promo.maxUses == null) {
          await tx.promoCode.update({ where: { id: promo.id }, data: { usedCount: { increment: 1 } } })
          appliedPromo = { id: promo.id, percentOff: promo.percentOff }
        } else {
          // Условный апдейт: применится, только если лимит ещё не достигнут.
          const upd = await tx.promoCode.updateMany({
            where: { id: promo.id, usedCount: { lt: promo.maxUses } },
            data: { usedCount: { increment: 1 } },
          })
          if (upd.count === 1) appliedPromo = { id: promo.id, percentOff: promo.percentOff }
          // upd.count === 0 → исчерпан в гонке: оформляем заявку без промокода.
        }
      }

      // Цену считаем на сервере из реально применённого промокода.
      const priceAtSubmit = computeGuidedPrice(
        base,
        campaign,
        appliedPromo ? { percentOff: appliedPromo.percentOff } : null,
      )

      // Места — внутри транзакции. Заявка резервирует место; при переполнении — лист ожидания.
      let cohortId: string | null = null
      let waitlist = false
      if (cohort) {
        cohortId = cohort.id
        const taken = await tx.application.count({
          where: { cohortId: cohort.id, status: { in: RESERVING_STATUSES } },
        })
        waitlist = cohort.seatsTotal - taken <= 0
      }

      const app = await tx.application.create({
        data: {
          name: data.name,
          contact: data.contact,
          comment: data.comment && data.comment.length > 0 ? data.comment : null,
          promoCodeId: appliedPromo?.id ?? null,
          campaignId: campaign?.id ?? null,
          cohortId,
          priceAtSubmit,
        },
      })
      return { id: app.id, priceRub: priceAtSubmit, waitlist }
    })
  } catch {
    return { ok: false, error: 'Не удалось отправить заявку. Попробуйте ещё раз.' }
  }

  // Ревалидация лендинга не должна влиять на уже зафиксированную заявку.
  try {
    revalidatePath('/')
  } catch {
    /* вне контекста запроса (напр. скрипт) — игнорируем */
  }
  return { ok: true, ...result }
}
