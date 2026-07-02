import Link from 'next/link'
import { requireUser } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { getModuleProgressMap } from '@/lib/progress'
import { cn } from '@/lib/cn'
import { ProgressBar } from '@/components/ProgressBar'
import { SectionHeading } from '@/components/ui'
import { Stagger, StaggerItem } from '@/components/Reveal'

const FLAGSHIP = new Set([8, 9])

export default async function ModulesPage() {
  const user = await requireUser()
  const [modules, progress] = await Promise.all([
    prisma.module.findMany({ orderBy: { order: 'asc' }, include: { _count: { select: { topics: true } } } }),
    getModuleProgressMap(user.id),
  ])
  return (
    <div>
      <SectionHeading
        eyebrow="ПРОГРАММА"
        title="Карта курса"
        subtitle="12 модулей · 72 недели · 5 проектов в портфолио"
      />
      <Stagger as="ul" stagger={0.05} className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => {
          const p = progress.get(m.id) ?? { done: 0, total: m._count.topics, percent: 0 }
          const flagship = FLAGSHIP.has(m.order)
          return (
            <StaggerItem
              as="li"
              key={m.id}
              className={cn(
                'group rounded-card border p-5 shadow-card transition-all duration-300 hover:-translate-y-1',
                flagship
                  ? 'border-accent/45 bg-surface shadow-glow hover:shadow-glow-strong'
                  : 'border-border bg-surface hover:border-accent/40 hover:shadow-card-hover',
              )}
            >
              <Link href={`/modules/${m.slug}`} className="block">
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'grid h-9 w-9 place-items-center rounded-btn font-bold',
                      flagship ? 'bg-accent text-on-accent' : 'bg-surface2 text-accent-text',
                    )}
                  >
                    {m.order}
                  </span>
                  {flagship ? (
                    <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-eyebrow text-accent-text">
                      Флагман
                    </span>
                  ) : (
                    <span className="text-[11px] uppercase tracking-eyebrow text-muted">Недели {m.weeks}</span>
                  )}
                </div>
                <h3 className="mt-4 text-base font-semibold leading-snug">{m.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{m.goal}</p>
                <div className="mt-4 border-t border-border pt-3">
                  <ProgressBar done={p.done} total={p.total} label="Пройдено" />
                </div>
              </Link>
            </StaggerItem>
          )
        })}
      </Stagger>
    </div>
  )
}
