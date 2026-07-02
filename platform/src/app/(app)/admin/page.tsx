import Link from 'next/link'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { percent } from '@/lib/progress'
import { Eyebrow } from '@/components/ui'

export default async function AdminOverview() {
  await requireAdmin()
  const [students, totalTopics] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: { id: true, name: true, isActive: true, _count: { select: { completions: true } } },
    }),
    prisma.topic.count(),
  ])
  const count = students.length
  const avg =
    count > 0
      ? Math.round(students.reduce((s, u) => s + percent(u._count.completions, totalTopics), 0) / count)
      : 0
  const stuck = students.filter((u) => u.isActive && u._count.completions === 0)

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Eyebrow>АДМИНКА</Eyebrow>
        <h1 className="mt-3 text-2xl font-semibold">Обзор</h1>
      </div>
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
      <p className="text-3xl font-semibold text-text">{value}</p>
      <p className="mt-1 text-[11px] uppercase tracking-eyebrow text-muted">{label}</p>
    </div>
  )
}
