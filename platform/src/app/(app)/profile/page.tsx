import { requireUser } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { getCourseProgress } from '@/lib/progress'
import { ProgressBar } from '@/components/ProgressBar'
import { Eyebrow } from '@/components/ui'

export default async function ProfilePage() {
  const sessionUser = await requireUser()
  const [user, course] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { name: true, email: true, role: true, createdAt: true },
    }),
    getCourseProgress(sessionUser.id),
  ])
  return (
    <div className="max-w-xl">
      <Eyebrow>ПРОФИЛЬ</Eyebrow>
      <h1 className="mt-3 text-2xl font-semibold">{user?.name}</h1>
      <dl className="mt-6 grid gap-3 rounded-card border border-border bg-surface p-6 text-sm shadow-card">
        <Row k="Email" v={user?.email ?? ''} />
        <Row k="Роль" v={user?.role === 'ADMIN' ? 'Администратор' : 'Ученик'} />
        <Row k="С нами с" v={user ? new Intl.DateTimeFormat('ru-RU').format(user.createdAt) : ''} />
      </dl>
      <div className="mt-6 rounded-card border border-border bg-surface p-6 shadow-card">
        <ProgressBar done={course.done} total={course.total} label="Общий прогресс" />
      </div>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="text-text">{v}</dd>
    </div>
  )
}
