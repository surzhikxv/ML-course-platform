import { cn } from '@/lib/cn'

/** Терракотовый индикатор прогресса. done/total → бар + подпись «X/Y · N%». */
export function ProgressBar({
  done,
  total,
  label,
  className,
}: {
  done: number
  total: number
  label?: string
  className?: string
}) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-baseline justify-between gap-3 text-[11px] uppercase tracking-eyebrow text-muted">
        <span>{label ?? 'Прогресс'}</span>
        <span className="text-accent-text">
          {done}/{total} · {pct}%
        </span>
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full border border-border bg-surface2"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Прогресс'}
      >
        <div
          className="h-full rounded-full bg-accent shadow-glow transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
