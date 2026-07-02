import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { CheckpointButton } from '@/components/CheckpointButton'
import { Eyebrow } from '@/components/ui'
import { WavyUnderline } from '@/components/WavyUnderline'

type Resource = { label: string; url: string }

export default async function LessonPage({ params }: { params: Promise<{ topicSlug: string }> }) {
  const { topicSlug } = await params
  const user = await requireUser()
  const topic = await prisma.topic.findUnique({ where: { slug: topicSlug }, include: { module: true } })
  if (!topic) notFound()

  const [prev, next, completion] = await Promise.all([
    prisma.topic.findFirst({
      where: { order: { lt: topic.order } },
      orderBy: { order: 'desc' },
      select: { slug: true, title: true, weeks: true },
    }),
    prisma.topic.findFirst({
      where: { order: { gt: topic.order } },
      orderBy: { order: 'asc' },
      select: { slug: true, title: true, weeks: true },
    }),
    prisma.checkpointCompletion.findUnique({
      where: { userId_topicId: { userId: user.id, topicId: topic.id } },
    }),
  ])
  const resources = (topic.resources as Resource[]) ?? []

  return (
    <article className="flex flex-col gap-8">
      <div>
        <Link href={`/modules/${topic.module.slug}`} className="text-sm text-muted hover:text-text">
          ← {topic.module.title}
        </Link>
        <div className="mt-3">
          <Eyebrow>МОДУЛЬ {topic.module.order} · ЦЕЛЬ: {topic.module.goal}</Eyebrow>
        </div>
        <h1 className="relative mt-4 inline-block text-[clamp(1.6rem,4vw,2.4rem)] font-semibold tracking-tight">
          Неделя {topic.weeks} · {topic.title}
          <WavyUnderline />
        </h1>
      </div>

      <Block title="Тема">
        <p className="leading-relaxed text-text/90">{topic.theme}</p>
      </Block>

      {resources.length > 0 && (
        <Block title="Ресурсы">
          <ul className="flex flex-col gap-2">
            {resources.map((r, i) => (
              <li key={i}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-accent-text hover:underline">
                  {r.label} <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </Block>
      )}

      <Block title="Практика">
        <p className="leading-relaxed text-text/90">{topic.practice}</p>
      </Block>

      <Block title="Чекпоинт">
        <p className="leading-relaxed text-text/90">{topic.checkpointText}</p>
        <div className="mt-5">
          <CheckpointButton topicId={topic.id} initialDone={!!completion} />
        </div>
      </Block>

      <nav className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-6 text-sm">
        {prev ? (
          <Link href={`/lessons/${prev.slug}`} className="text-muted hover:text-text">
            ← Нед. {prev.weeks} · {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/lessons/${next.slug}`} className="text-right text-muted hover:text-text">
            Нед. {next.weeks} · {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card">
      <h2 className="text-[11px] uppercase tracking-eyebrow text-muted">
        <span className="mr-2 inline-block h-px w-6 translate-y-[-3px] bg-accent align-middle" />
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}
