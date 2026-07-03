import Link from 'next/link'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { percent } from '@/lib/progress'
import { effectiveCampaignWhere, RESERVING_STATUSES } from '@/lib/offer'
import { Eyebrow } from '@/components/ui'

export default async function AdminOverview() {
  await requireAdmin()
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 24 * 3_600_000)

  const [students, totalTopics, appsTotal, appsWeek, appsNew, campaign, cohort] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: { id: true, name: true, isActive: true, _count: { select: { completions: true } } },
    }),
    prisma.topic.count(),
    prisma.application.count(),
    prisma.application.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.application.count({ where: { status: 'NEW' } }),
    prisma.discountCampaign.findFirst({ where: effectiveCampaignWhere(now), orderBy: { endsAt: 'asc' } }),
    prisma.cohort.findFirst({ where: { active: true }, orderBy: { startsAt: 'asc' } }),
  ])

  const count = students.length
  const avg =
    count > 0
      ? Math.round(students.reduce((s, u) => s + percent(u._count.completions, totalTopics), 0) / count)
      : 0
  const stuck = students.filter((u) => u.isActive && u._count.completions === 0)

  let seatsLeft: number | null = null
  if (cohort) {
    const taken = await prisma.application.count({
      where: { cohortId: cohort.id, status: { in: RESERVING_STATUSES } },
    })
    seatsLeft = Math.max(0, cohort.seatsTotal - taken)
  }
  const daysLeft = campaign ? Math.max(0, Math.ceil((campaign.endsAt.getTime() - now.getTime()) / 86_400_000)) : null

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Eyebrow>АДМИНКА</Eyebrow>
        <h1 className="mt-3 text-2xl font-semibold">Обзор</h1>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm uppercase tracking-eyebrow text-muted">Продажи</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Заявок всего" value={String(appsTotal)} />
          <Stat label="Заявок за 7 дней" value={String(appsWeek)} />
          <Stat label="Новых (не обработаны)" value={String(appsNew)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card
            title="Активная кампания"
            body={
              campaign ? (
                <>
                  <p className="text-lg font-semibold">
                    {campaign.name} · −{campaign.percentOff}%
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {daysLeft === 0 ? 'заканчивается сегодня' : `осталось дней: ${daysLeft}`}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">Нет активной кампании</p>
              )
            }
          />
          <Card
            title="Свободные места потока"
            body={
              cohort ? (
                <>
                  <p className="text-3xl font-semibold tabular-nums">
                    {seatsLeft}
                    <span className="text-base font-normal text-muted"> из {cohort.seatsTotal}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted">{cohort.title}</p>
                </>
              ) : (
                <p className="text-sm text-muted">Нет активного потока</p>
              )
            }
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/applications" className="rounded-btn border border-border bg-surface px-4 py-2.5 text-sm hover:border-accent/50">
            Заявки →
          </Link>
          <Link href="/admin/sales" className="rounded-btn border border-border bg-surface px-4 py-2.5 text-sm hover:border-accent/50">
            Продажи →
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm uppercase tracking-eyebrow text-muted">Ученики</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Учеников" value={String(count)} />
          <Stat label="Средний прогресс" value={`${avg}%`} />
          <Stat label="Не начали" value={String(stuck.length)} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/students" className="rounded-btn border border-border bg-surface px-4 py-2.5 text-sm hover:border-accent/50">
            Ученики →
          </Link>
          <Link href="/admin/content" className="rounded-btn border border-border bg-surface px-4 py-2.5 text-sm hover:border-accent/50">
            Контент →
          </Link>
        </div>
      </section>

      {stuck.length > 0 && (
        <section>
          <h2 className="text-sm uppercase tracking-eyebrow text-muted">Застрявшие (0 чекпоинтов)</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {stuck.map((u) => (
              <li key={u.id}>
                <Link href={`/admin/students/${u.id}`} className="text-accent-text hover:underline">
                  {u.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-6 shadow-card">
      <p className="text-3xl font-semibold tabular-nums text-text">{value}</p>
      <p className="mt-1 text-[11px] uppercase tracking-eyebrow text-muted">{label}</p>
    </div>
  )
}

function Card({ title, body }: { title: string; body: React.ReactNode }) {
  return (
    <div className="rounded-card border border-border bg-surface p-6 shadow-card">
      <p className="text-[11px] uppercase tracking-eyebrow text-muted">{title}</p>
      <div className="mt-2">{body}</div>
    </div>
  )
}
