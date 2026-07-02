'use client'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

/**
 * Лёгкий параллакс по скроллу: элемент едет по Y между +distance и -distance,
 * пока проходит вьюпорт. Только transform (60fps). Под reduced-motion выключен.
 */
export function Parallax({
  children,
  className,
  distance = 46,
}: {
  children: ReactNode
  className?: string
  distance?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance])

  return (
    <motion.div ref={ref} style={reduced ? undefined : { y }} className={className}>
      {children}
    </motion.div>
  )
}
