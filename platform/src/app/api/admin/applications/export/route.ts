import type { NextRequest } from 'next/server'
import type { ApplicationStatus } from '@prisma/client'
import { requireAdmin } from '@/lib/auth-guards'
import { prisma } from '@/lib/db'
import { formatDateTimeMsk } from '@/lib/format'
import { STATUS_LABELS, isApplicationStatus } from '@/lib/applications'

export const dynamic = 'force-dynamic'

/** Экранирование ячейки CSV (RFC 4180): кавычки удваиваются, спецсимволы → в кавычки. */
function csvCell(value: string): string {
  const s = value ?? ''
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET(req: NextRequest) {
  await requireAdmin() // guard обязателен внутри route handler'а
  const statusParam = req.nextUrl.searchParams.get('status')
  const status: ApplicationStatus | undefined = isApplicationStatus(statusParam) ? statusParam : undefined

  const apps = await prisma.application.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { promoCode: { select: { code: true } }, cohort: { select: { title: true } } },
  })

  const header = ['Дата', 'Имя', 'Контакт', 'Цена, ₽', 'Промокод', 'Поток', 'Статус', 'Заметка админа', 'Комментарий']
  const rows = apps.map((a) => [
    formatDateTimeMsk(a.createdAt),
    a.name,
    a.contact,
    String(a.priceAtSubmit),
    a.promoCode?.code ?? '',
    a.cohort?.title ?? '',
    STATUS_LABELS[a.status],
    a.adminNote ?? '',
    a.comment ?? '',
  ])

  const body = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
  const csv = '﻿' + body // BOM — чтобы Excel распознал UTF-8
  const filename = `applications-${new Date().toISOString().slice(0, 10)}.csv`

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
