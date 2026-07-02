import Link from 'next/link'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { Eyebrow } from '@/components/ui'
import { ReimportButton } from '@/components/ReimportButton'

export default async function ContentPage() {
  await requireAdmin()
  const modules = await prisma.module.findMany({
    orderBy: { order: 'asc' },
    include: { topics: { orderBy: { order: 'asc' } } },
  })
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Eyebrow>АДМИНКА · КОНТЕНТ</Eyebrow>
          <h1 className="mt-2 text-2xl font-semibold">Модули и темы</h1>
        </div>
        <ReimportButton />
      </div>
      <ul className="flex flex-col gap-4">
        {modules.map((m) => (
          <li key={m.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">
                {m.order}. {m.title}
              </h2>
              <span className="text-xs text-muted">недель: {m.topics.length}</span>
            </div>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {m.topics.map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/content/${t.slug}`} className="text-sm text-accent-text hover:underline">
                    Нед. {t.weeks} · {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  )
}
