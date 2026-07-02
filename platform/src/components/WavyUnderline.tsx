'use client'
import { motion } from 'motion/react'
import { cn } from '@/lib/cn'
import { EASE_OUT } from '@/theme/tokens'
import { inViewport } from '@/lib/motion'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

/**
 * Рисованное волнистое подчёркивание под ключевым словом. Инлайн-SVG-путь,
 * который «дорисовывается» (pathLength 0→1) при попадании во вьюпорт.
 * non-scaling-stroke держит толщину постоянной при растяжении по ширине слова.
 */
export function WavyUnderline({
  className,
  delay = 0.35,
}: {
  className?: string
  delay?: number
}) {
  const reduced = usePrefersReducedMotion()

  return (
    <svg
      viewBox="0 0 120 12"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute -bottom-[0.14em] left-0 h-[0.4em] w-full overflow-visible text-accent',
        className,
      )}
    >
      <motion.path
        d="M2 7.5 C 16 2.5, 28 2, 42 6.5 S 68 12, 82 6.5 S 106 2, 118 6"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={inViewport}
        transition={{
          pathLength: { duration: reduced ? 0 : 0.9, ease: EASE_OUT, delay: reduced ? 0 : delay },
          opacity: { duration: reduced ? 0 : 0.2, delay: reduced ? 0 : delay },
        }}
      />
    </svg>
  )
}
