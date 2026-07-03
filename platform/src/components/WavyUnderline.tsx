'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/cn'
import { EASE_OUT } from '@/theme/tokens'
import { inViewport } from '@/lib/motion'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

/**
 * Рисованное волнистое подчёркивание под ключевым словом. Путь строится по
 * ФАКТИЧЕСКОЙ ширине элемента (ResizeObserver), а не растягивается из фиксированного
 * viewBox — поэтому шаг волны постоянный на любой ширине (не превращается в дуги).
 *
 * Геометрия в пиксель-пространстве: viewBox совпадает с боксом 1:1, поэтому 1 юнит = 1px.
 * Всё масштабируется от высоты контейнера (0.4em):
 *   - период     = высота × 4.4   (постоянный шаг ≈ 1.76em по всей ширине)
 *   - амплитуда  = высота × 0.21  (мелкая, аккуратная волна)
 *   - толщина    = высота × 0.12  (зависит от кегля, но НЕ от ширины слова)
 * Число полупериодов округляется до целого → волна начинается и заканчивается ровно
 * на средней линии, без обрезков. Концы — round caps. Draw-in: pathLength 0→1 во вьюпорте.
 *
 * Позиция по вертикали: -bottom-[0.35em] опускает волну ПОД выносные элементы букв
 * (замеренный десцендер «у» в JetBrains Mono ≈0.18em ниже базовой линии), сохраняя
 * зазор ≥0.06em между низом выносного и ВЕРХОМ ОБВОДКИ гребня (учтён half-stroke).
 * Гребень пути = mid−amp; mid = низ строки + 0.35em − 0.5·H.
 */

const PERIOD_FACTOR = 4.4
const AMPLITUDE_FACTOR = 0.21
const STROKE_FACTOR = 0.12
const STROKE_MIN = 1.4
const STROKE_MAX = 3.4
// Ручки кубического Безье, приближающего синус: горизонтальный вынос ≈ 0.4244·полупериод,
// вертикальный ≈ 1.333·амплитуда — даёт гладкую (C1-непрерывную) синусоиду на стыках.
const HANDLE_X = 0.4244
const HANDLE_Y = 1.3333

/** Строит `d` гладкой волны из кубических сегментов (по одному на полупериод). */
function buildWavePath(w: number, h: number): string {
  const mid = h / 2
  const amp = AMPLITUDE_FACTOR * h
  const idealHalf = (PERIOD_FACTOR * h) / 2
  const segments = Math.max(2, Math.round(w / idealHalf)) // целое число полупериодов, минимум 2
  const step = w / segments // фактический полупериод — ровно заполняет ширину
  const cx = HANDLE_X * step
  const hy = HANDLE_Y * amp
  let d = `M 0 ${mid.toFixed(2)}`
  for (let i = 0; i < segments; i++) {
    const x0 = i * step
    const x1 = (i + 1) * step
    const cy = mid + (i % 2 === 0 ? -hy : hy) // чередуем гребень / впадину
    d += ` C ${(x0 + cx).toFixed(2)} ${cy.toFixed(2)}, ${(x1 - cx).toFixed(2)} ${cy.toFixed(
      2,
    )}, ${x1.toFixed(2)} ${mid.toFixed(2)}`
  }
  return d
}

// useLayoutEffect на клиенте (замер до кадра, без мигания), useEffect на сервере (без варнинга).
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export function WavyUnderline({
  className,
  delay = 0.35,
}: {
  className?: string
  delay?: number
}) {
  const reduced = usePrefersReducedMotion()
  const ref = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      setSize((prev) =>
        prev && Math.abs(prev.w - r.width) < 0.5 && Math.abs(prev.h - r.height) < 0.5
          ? prev
          : { w: r.width, h: r.height },
      )
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const strokeWidth = size
    ? Math.min(STROKE_MAX, Math.max(STROKE_MIN, size.h * STROKE_FACTOR))
    : 2
  const d = size ? buildWavePath(size.w, size.h) : null

  return (
    <svg
      ref={ref}
      viewBox={size ? `0 0 ${size.w} ${size.h}` : undefined}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute -bottom-[0.35em] left-0 h-[0.4em] w-full overflow-visible text-accent',
        className,
      )}
    >
      {/* Путь рисуем только после замера (SSR-безопасно: до измерения ничего не рендерим). */}
      {d && (
        <motion.path
          d={d}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={inViewport}
          transition={{
            pathLength: { duration: reduced ? 0 : 0.9, ease: EASE_OUT, delay: reduced ? 0 : delay },
            opacity: { duration: reduced ? 0 : 0.2, delay: reduced ? 0 : delay },
          }}
        />
      )}
    </svg>
  )
}
