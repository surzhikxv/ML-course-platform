'use client'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

/** Русское склонение слова «день» под число дней. */
function pluralDays(d: number): string {
  const mod100 = d % 100
  const mod10 = d % 10
  if (mod100 >= 11 && mod100 <= 14) return 'дней'
  if (mod10 === 1) return 'день'
  if (mod10 >= 2 && mod10 <= 4) return 'дня'
  return 'дней'
}

/** «3 дня 14:22:05» — дни (если есть) + HH:MM:SS. */
function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`
  return days > 0 ? `${days} ${pluralDays(days)} ${clock}` : clock
}

/**
 * Честный обратный отсчёт до `endsAt` (ISO). Тикает раз в секунду, при нуле
 * скрывается. Никаких перезапусков. Hydration-safe: до монтирования (и на
 * сервере) значение неизвестно → рендерим пустой контейнер, заполняем в useEffect.
 */
export function CountdownTimer({ endsAt, className }: { endsAt: string; className?: string }) {
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    const target = new Date(endsAt).getTime()
    const tick = () => setRemaining(target - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])

  // Сервер и первый клиентский рендер: значение ещё не посчитано — пустой контейнер.
  if (remaining === null) {
    return <span className={cn('tabular-nums', className)} suppressHydrationWarning />
  }
  // Кампания истекла на клиенте — таймер исчезает (остальное обновит revalidate).
  if (remaining <= 0) return null

  return (
    <span className={cn('tabular-nums', className)} aria-live="off">
      {formatRemaining(remaining)}
    </span>
  )
}
