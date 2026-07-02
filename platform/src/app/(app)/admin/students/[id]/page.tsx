import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { getCourseProgress, getModuleProgressMap } from '@/lib/progress'
import { ProgressBar } from '@/components/ProgressBar'
import { ToggleActive } from '@/components/ToggleActive'
import { Eyebrow } from '@/components/ui'

export default async function StudentDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, isActive: true, role: true },
  })
  if (!user || user.role !== 'STUDENT') notFound()
  const [course, modProgress, modules] = await Promise.all([
    getCourseProgress(user.id),
    getModuleProgressMap(user.id),
    prisma.module.findMany({ orderBy: { order: 'asc' } }),
  ])
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/students" className="text-sm text-muted hover:text-text">
        ← Ученики
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Eyebrow>УЧЕНИК</Eyebrow>
          <h1 className="mt-2 text-2xl font-semibold">{user.name}</h1>
          <p className="text-sm text-muted">
            {user.email}
            {!user.isActive && ' · отключён'}
          </p>
        </div>
        <ToggleActive userId={user.id} isActive={user.isActive} />
      </div>
      <div className="rounded-card border border-border bg-surface p-6 shadow-card">
        <ProgressBar done={course.done} total={course.total} label="Общий прогресс" />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {modules.map((m) => {
          const p = modProgress.get(m.id) ?? { done: 0, total: 0, percent: 0 }
          return (
            <li key={m.id} className="rounded-card border border-border bg-surface p-4 shadow-card">
              <p className="text-sm font-medium">
                {m.order}. {m.title}
              </p>
              <div className="mt-3">
                <ProgressBar done={p.done} total={p.total} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
