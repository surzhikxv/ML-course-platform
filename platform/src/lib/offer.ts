import { ApplicationStatus } from '@prisma/client'
import { prisma } from '@/lib/db'

// --- Публичные типы оффера (контракт; потребитель — лендинг) ---

export type PublicCampaign = { name: string; percentOff: number; endsAt: string /* ISO */ }
export type PublicCohort = { title: string; startsAt: string; seatsTotal: number; seatsLeft: number }
export type PublicTier = { id: 'self' | 'guided'; title: string; priceRub: number; features: string[] }
export type Offer = {
  tiers: PublicTier[]
  guided: { basePriceRub: number; finalPriceRub: number; campaign: PublicCampaign | null }
  cohort: PublicCohort | null
}

/** Базовая цена guided по умолчанию, если в БД нет строк Tier. */
export const DEFAULT_GUIDED_PRICE = 45000

/** Дефолтные тарифы из кода — используются, только если таблица Tier пуста (в БД не пишем). */
export const DEFAULT_TIERS: PublicTier[] = [
  {
    id: 'self',
    title: 'Сам по маршруту',
    priceRub: 0,
    features: [
      'Полный доступ ко всем материалам курса',
      'Маршрут из 12 модулей и чекпоинтов',
      'Практические задания по каждой теме',
      'Обновления программы',
    ],
  },
  {
    id: 'guided',
    title: 'С сопровождением',
    priceRub: DEFAULT_GUIDED_PRICE,
    features: [
      'Всё из тарифа «Сам по маршруту»',
      'Личное сопровождение наставника',
      'Разбор ваших работ и код-ревью',
      'Ответы на вопросы по программе',
      'Помощь с итоговым проектом',
    ],
  },
]

/** Статусы, которые резервируют место в потоке. */
export const RESERVING_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.NEW,
  ApplicationStatus.CONTACTED,
  ApplicationStatus.PAID,
]

type PercentSource = { percentOff: number } | null | undefined

/** Лучшая скидка (в процентах) из кампании и промокода — НЕ суммируются. */
export function bestPercentOff(campaign: PercentSource, promo: PercentSource): number {
  return Math.max(campaign?.percentOff ?? 0, promo?.percentOff ?? 0)
}

/**
 * Цена guided после лучшей из скидок (кампания vs промокод), не суммируя.
 * Чистая функция — для тестов и переиспользования на сервере.
 */
export function computeGuidedPrice(base: number, campaign: PercentSource, promo: PercentSource): number {
  const pct = bestPercentOff(campaign, promo)
  return Math.round((base * (100 - pct)) / 100)
}

/**
 * Условие эффективной кампании (для findFirst): active && now < endsAt &&
 * (startsAt == null || now >= startsAt). Ближайший endsAt — первой.
 */
export function effectiveCampaignWhere(now: Date) {
  return {
    active: true,
    endsAt: { gt: now },
    OR: [{ startsAt: null }, { startsAt: { lte: now } }],
  }
}

/** Публичный оффер для лендинга: тарифы, цена guided с учётом активной кампании, поток. */
export async function getOffer(): Promise<Offer> {
  const now = new Date()

  const [tierRows, campaign, cohortRow] = await Promise.all([
    prisma.tier.findMany({ orderBy: { sort: 'asc' } }),
    prisma.discountCampaign.findFirst({
      where: effectiveCampaignWhere(now),
      orderBy: { endsAt: 'asc' },
    }),
    prisma.cohort.findFirst({ where: { active: true }, orderBy: { startsAt: 'asc' } }),
  ])

  // Тарифы: если строк нет — дефолты из кода (в БД не пишем).
  let tiers: PublicTier[]
  let basePriceRub: number
  if (tierRows.length === 0) {
    tiers = DEFAULT_TIERS
    basePriceRub = DEFAULT_GUIDED_PRICE
  } else {
    tiers = tierRows
      .filter((t) => t.active)
      .map((t) => ({
        id: t.id as 'self' | 'guided',
        title: t.title,
        priceRub: t.priceRub,
        features: t.features,
      }))
    basePriceRub = tierRows.find((t) => t.id === 'guided')?.priceRub ?? DEFAULT_GUIDED_PRICE
  }

  const publicCampaign: PublicCampaign | null = campaign
    ? { name: campaign.name, percentOff: campaign.percentOff, endsAt: campaign.endsAt.toISOString() }
    : null

  const finalPriceRub = computeGuidedPrice(basePriceRub, campaign, null)

  let cohort: PublicCohort | null = null
  if (cohortRow) {
    const taken = await prisma.application.count({
      where: { cohortId: cohortRow.id, status: { in: RESERVING_STATUSES } },
    })
    cohort = {
      title: cohortRow.title,
      startsAt: cohortRow.startsAt.toISOString(),
      seatsTotal: cohortRow.seatsTotal,
      seatsLeft: Math.max(0, cohortRow.seatsTotal - taken),
    }
  }

  return {
    tiers,
    guided: { basePriceRub, finalPriceRub, campaign: publicCampaign },
    cohort,
  }
}
