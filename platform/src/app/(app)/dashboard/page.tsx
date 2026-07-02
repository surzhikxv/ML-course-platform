import Link from 'next/link'
import { requireUser } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { getCourseProgress, getModuleProgressMap, getNextTopic } from '@/lib/progress'
import { ProgressBar } from '@/components/ProgressBar'
import { Button, Eyebrow } from '@/components/ui'
import { Reveal } from '@/components/Reveal'

export default async function DashboardPage() {
  const user = await requireUser()
  const [course, modProgress, next, modules] = await Promise.all([
    getCourseProgress(user.id),
    getModuleProgressMap(user.id),
    getNextTopic(user.id),
    prisma.module.findMany({ orderBy: { order: 'asc' } }),
  ])

  return (
    <div className="flex flex-col gap-10">
      <Reveal>
        <Eyebrow>ПРОГРЕСС КУРСА</Eyebrow>
        <h1 className="mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-semibold tracking-tight">
          Привет, {user.name}
        </h1>
        <div className="mt-6 rounded-card border border-border bg-surface p-6 shadow-card">
          <ProgressBar done={course.done} total={course.total} label="Общий прогресс" />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">
              {next ? (
                <>
                  Продолжить:{' '}
                  <span className="text-text">
                    Неделя {next.weeks} · {next.title}
                  </span>
                </>
              ) : (
                'Все чекпоинты пройдены. 🎉'
              )}
            </p>
            {next && <Button href={`/lessons/${next.slug}`}>Продолжить →</Button>}
          </div>
        </div>
      </Reveal>

      <section>
        <h2 className="text-sm uppercase tracking-eyebrow text-muted">Модули</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {modules.map((m) => {
            const p = modProgress.get(m.id) ?? { done: 0, total: 0, percent: 0 }
            return (
              <li
                key={m.id}
                className="rounded-card border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-1 hover:border-accent/40 hover:shadow-card-hover"
              >
                <Link href={`/modules/${m.slug}`} className="block">
                  <div className="flex items-center justify-between">
                    <span className="grid h-9 w-9 place-items-center rounded-btn bg-surface2 font-bold text-accent-text">
                      {m.order}
                    </span>
                    <span className="text-[11px] uppercase tracking-eyebrow text-muted">Недели {m.weeks}</span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{m.title}</h3>
                  <div className="mt-4">
                    <ProgressBar done={p.done} total={p.total} label="Пройдено" />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
