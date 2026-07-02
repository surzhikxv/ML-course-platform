import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { TopicEditForm } from '@/components/TopicEditForm'
import { ModuleEditForm } from '@/components/ModuleEditForm'
import { Eyebrow } from '@/components/ui'

type Resource = { label: string; url: string }

export default async function ContentEditPage({ params }: { params: Promise<{ topicSlug: string }> }) {
  await requireAdmin()
  const { topicSlug } = await params
  const topic = await prisma.topic.findUnique({ where: { slug: topicSlug }, include: { module: true } })
  if (!topic) notFound()
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/content" className="text-sm text-muted hover:text-text">
        ← Контент
      </Link>
      <div>
        <Eyebrow>РЕДАКТИРОВАНИЕ ТЕМЫ · НЕД. {topic.weeks}</Eyebrow>
        <h1 className="mt-2 text-2xl font-semibold">{topic.title}</h1>
        <p className="text-sm text-muted">
          Модуль {topic.module.order} · {topic.module.title}
        </p>
      </div>
      <TopicEditForm
        slug={topic.slug}
        initial={{
          title: topic.title,
          theme: topic.theme,
          practice: topic.practice,
          checkpointText: topic.checkpointText,
          resources: (topic.resources as Resource[]) ?? [],
        }}
      />
      <details className="rounded-card border border-border bg-surface p-5">
        <summary className="cursor-pointer text-sm font-medium text-accent-text">
          Редактировать модуль «{topic.module.title}»
        </summary>
        <div className="mt-4">
          <ModuleEditForm
            slug={topic.module.slug}
            initial={{
              title: topic.module.title,
              goal: topic.module.goal,
              artifact: topic.module.artifact,
              intro: topic.module.intro,
              aiNote: topic.module.aiNote,
            }}
          />
        </div>
      </details>
    </div>
  )
}
