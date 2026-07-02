import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { getCompletedTopicIds } from '@/lib/progress'
import { ProgressBar } from '@/components/ProgressBar'
import { Eyebrow } from '@/components/ui'

export default async function ModulePage({ params }: { params: Promise<{ moduleSlug: string }> }) {
  const { moduleSlug } = await params
  const user = await requireUser()
  const mod = await prisma.module.findUnique({
    where: { slug: moduleSlug },
    include: { topics: { orderBy: { order: 'asc' } } },
  })
  if (!mod) notFound()
  const done = await getCompletedTopicIds(user.id)
  const doneCount = mod.topics.filter((t) => done.has(t.id)).length

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/modules" className="text-sm text-muted hover:text-text">
          ← Карта курса
        </Link>
        <div className="mt-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-btn bg-surface2 font-bold text-accent-text">
            {mod.order}
          </span>
          <Eyebrow>МОДУЛЬ · НЕДЕЛИ {mod.weeks}</Eyebrow>
        </div>
        <h1 className="mt-3 text-[clamp(1.7rem,4vw,2.5rem)] font-semibold tracking-tight">{mod.title}</h1>
        <p className="mt-3 max-w-2xl text-muted">{mod.goal}</p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-btn border border-border bg-surface px-3 py-2 text-sm">
          <span className="text-accent-text">Артефакт:</span> <span className="text-text/90">{mod.artifact}</span>
        </div>
        {mod.intro && (
          <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">{mod.intro}</p>
        )}
        <div className="mt-6 max-w-md">
          <ProgressBar done={doneCount} total={mod.topics.length} label="Прогресс модуля" />
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {mod.topics.map((t) => {
          const isDone = done.has(t.id)
          return (
            <li key={t.id}>
              <Link
                href={`/lessons/${t.slug}`}
                className="flex items-center gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card-hover"
              >
                <span
                  className={
                    isDone
                      ? 'grid h-7 w-7 place-items-center rounded-full bg-accent text-on-accent'
                      : 'grid h-7 w-7 place-items-center rounded-full border border-border text-muted'
                  }
                  aria-hidden
                >
                  {isDone ? '✓' : ''}
                </span>
                <span className="text-[11px] uppercase tracking-eyebrow text-muted">Нед. {t.weeks}</span>
                <span className="flex-1 font-medium">{t.title}</span>
                <span className="text-muted">→</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
