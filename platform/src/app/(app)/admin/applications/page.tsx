import Link from 'next/link'
import type { ApplicationStatus } from '@prisma/client'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { BASE_PATH } from '@/lib/base-path'
import { formatRub, formatDateTimeMsk } from '@/lib/format'
import { STATUS_VALUES, STATUS_LABELS, isApplicationStatus } from '@/lib/applications'
import { cn } from '@/lib/cn'
import { Eyebrow } from '@/components/ui'
import { StatusSelect } from './StatusSelect'
import { AdminNoteCell } from './AdminNoteCell'

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  await requireAdmin()
  const sp = await searchParams
  const status = isApplicationStatus(sp.status) ? sp.status : undefined

  const [apps, grouped] = await Promise.all([
    prisma.application.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { promoCode: { select: { code: true } } },
    }),
    prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
  ])
  const countOf = (s: ApplicationStatus) => grouped.find((g) => g.status === s)?._count._all ?? 0
  const total = grouped.reduce((n, g) => n + g._count._all, 0)

  const exportHref = `${BASE_PATH}/api/admin/applications/export${status ? `?status=${status}` : ''}`

  const chips: { label: string; value?: ApplicationStatus; count: number }[] = [
    { label: 'Все', value: undefined, count: total },
    ...STATUS_VALUES.map((s) => ({ label: STATUS_LABELS[s], value: s, count: countOf(s) })),
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Eyebrow>АДМИНКА · ЗАЯВКИ</Eyebrow>
          <h1 className="mt-2 text-2xl font-semibold">Заявки ({total})</h1>
        </div>
        <a
          href={exportHref}
          className="rounded-btn border border-border bg-surface px-4 py-2.5 text-sm hover:border-accent/50"
        >
          Экспорт CSV →
        </a>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => {
          const active = status === c.value
          return (
            <Link
              key={c.label}
              href={c.value ? `/admin/applications?status=${c.value}` : '/admin/applications'}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-btn border px-3 py-1.5 text-xs transition-colors',
                active ? 'border-accent/60 bg-accent/12 text-accent-text' : 'border-border text-muted hover:text-text',
              )}
            >
              {c.label} <span className="tabular-nums opacity-70">{c.count}</span>
            </Link>
          )
        })}
      </div>

      {apps.length === 0 ? (
        <p className="rounded-card border border-border bg-surface p-6 text-sm text-muted shadow-card">
          {status ? 'Заявок с таким статусом пока нет.' : 'Заявок пока нет.'}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
          <table className="w-full min-w-[880px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] uppercase tracking-eyebrow text-muted">
                <th className="px-4 py-3 font-medium">Дата</th>
                <th className="px-4 py-3 font-medium">Имя</th>
                <th className="px-4 py-3 font-medium">Контакт</th>
                <th className="px-4 py-3 font-medium">Цена</th>
                <th className="px-4 py-3 font-medium">Промокод</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Заметка</th>
                <th className="px-4 py-3 font-medium">Комментарий</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-b border-border/60 last:border-0 align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted tabular-nums">
                    {formatDateTimeMsk(a.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-medium">{a.name}</td>
                  <td className="px-4 py-3 text-muted">{a.contact}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatRub(a.priceAtSubmit)}</td>
                  <td className="px-4 py-3 text-xs">{a.promoCode?.code ?? '—'}</td>
                  <td className="px-4 py-3">
                    <StatusSelect id={a.id} status={a.status} />
                  </td>
                  <td className="px-4 py-3">
                    <AdminNoteCell id={a.id} note={a.adminNote} />
                  </td>
                  <td className="max-w-[260px] px-4 py-3 text-xs text-muted">{a.comment ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
