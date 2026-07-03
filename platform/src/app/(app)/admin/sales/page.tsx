import type { ReactNode } from 'react'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { DEFAULT_GUIDED_PRICE, RESERVING_STATUSES } from '@/lib/offer'
import { Eyebrow } from '@/components/ui'
import { GuidedPriceForm } from './GuidedPriceForm'
import { CampaignsManager, type CampaignRow } from './CampaignsManager'
import { PromosManager, type PromoRow } from './PromosManager'
import { CohortForm, type CohortData } from './CohortForm'

export default async function SalesPage() {
  await requireAdmin()

  const [guided, campaigns, promos, cohort] = await Promise.all([
    prisma.tier.findUnique({ where: { id: 'guided' } }),
    prisma.discountCampaign.findMany({ orderBy: [{ active: 'desc' }, { endsAt: 'asc' }] }),
    prisma.promoCode.findMany({ orderBy: [{ active: 'desc' }, { createdAt: 'desc' }] }),
    prisma.cohort.findFirst({ where: { active: true }, orderBy: { startsAt: 'asc' } }),
  ])

  let cohortData: CohortData = null
  if (cohort) {
    const taken = await prisma.application.count({
      where: { cohortId: cohort.id, status: { in: RESERVING_STATUSES } },
    })
    cohortData = {
      id: cohort.id,
      title: cohort.title,
      startsAt: cohort.startsAt.toISOString(),
      seatsTotal: cohort.seatsTotal,
      active: cohort.active,
      seatsLeft: Math.max(0, cohort.seatsTotal - taken),
    }
  }

  const campaignRows: CampaignRow[] = campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    percentOff: c.percentOff,
    startsAt: c.startsAt?.toISOString() ?? null,
    endsAt: c.endsAt.toISOString(),
    active: c.active,
  }))

  const promoRows: PromoRow[] = promos.map((p) => ({
    id: p.id,
    code: p.code,
    percentOff: p.percentOff,
    maxUses: p.maxUses,
    usedCount: p.usedCount,
    expiresAt: p.expiresAt?.toISOString() ?? null,
    active: p.active,
    note: p.note,
  }))

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Eyebrow>АДМИНКА · ПРОДАЖИ</Eyebrow>
        <h1 className="mt-2 text-2xl font-semibold">Продажи</h1>
      </div>

      <Block title="Тариф «С сопровождением»">
        <GuidedPriceForm priceRub={guided?.priceRub ?? DEFAULT_GUIDED_PRICE} />
      </Block>

      <Block
        title="Кампании скидок"
        hint="Эффективной считается одна — с ближайшим окончанием. Скидки не суммируются с промокодами (действует лучшая)."
      >
        <CampaignsManager campaigns={campaignRows} />
      </Block>

      <Block title="Промокоды">
        <PromosManager promos={promoRows} />
      </Block>

      <Block title="Поток набора" hint="Активным считается один поток.">
        <CohortForm cohort={cohortData} />
      </Block>
    </div>
  )
}

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  )
}
