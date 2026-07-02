import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * Семантическая секция с якорем. scroll-mt даёт отступ под sticky-навбар,
 * tabIndex=-1 позволяет фокусироваться после перехода по якорю (a11y).
 */
export function Section({
  id,
  children,
  className,
  labelledBy,
}: {
  id: string
  children: ReactNode
  className?: string
  labelledBy?: string
}) {
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className={cn('relative scroll-mt-24 py-20 outline-none sm:py-28', className)}
    >
      {children}
    </section>
  )
}
