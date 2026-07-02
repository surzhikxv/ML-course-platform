import Link from 'next/link'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { ProgressBar } from '@/components/ProgressBar'
import { ToggleActive } from '@/components/ToggleActive'
import { Eyebrow } from '@/components/ui'

export default async function StudentsPage() {
  await requireAdmin()
  const [students, total] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, email: true, isActive: true, _count: { select: { completions: true } } },
    }),
    prisma.topic.count(),
  ])
  return (
    <div>
      <Eyebrow>АДМИНКА · УЧЕНИКИ</Eyebrow>
      <h1 className="mt-3 text-2xl font-semibold">Ученики ({students.length})</h1>
      <ul className="mt-6 flex flex-col gap-3">
        {students.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-4 rounded-card border border-border bg-surface p-4 shadow-card">
            <div className="min-w-[180px] flex-1">
              <Link href={`/admin/students/${u.id}`} className="font-medium text-accent-text hover:underline">
                {u.name}
              </Link>
              <p className="text-xs text-muted">
                {u.email}
                {!u.isActive && ' · отключён'}
              </p>
            </div>
            <div className="w-48">
              <ProgressBar done={u._count.completions} total={total} />
            </div>
            <ToggleActive userId={u.id} isActive={u.isActive} />
          </li>
        ))}
      </ul>
    </div>
  )
}
