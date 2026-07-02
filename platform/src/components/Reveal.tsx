'use client'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { fadeIn, fadeUp, inViewport, staggerContainer } from '@/lib/motion'
import { usePrefersReducedMotion } from '@/lib/hooks/usePrefersReducedMotion'

// Разрешённые семантические теги для motion-обёрток.
const TAGS = {
  div: motion.div,
  section: motion.section,
  ul: motion.ul,
  li: motion.li,
  h2: motion.h2,
  p: motion.p,
  span: motion.span,
} as const

type Tag = keyof typeof TAGS

type BaseProps = {
  children: ReactNode
  className?: string
  as?: Tag
}

/** Одиночный scroll-reveal: opacity 0→1, y 28→0 (или только opacity в reduced). */
export function Reveal({ children, className, as = 'div' }: BaseProps) {
  const reduced = usePrefersReducedMotion()
  const Comp = TAGS[as] as typeof motion.div
  return (
    <Comp
      className={className}
      variants={reduced ? fadeIn : fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={inViewport}
    >
      {children}
    </Comp>
  )
}

/** Контейнер со стаггером: дети-<StaggerItem> появляются по очереди. */
export function Stagger({
  children,
  className,
  as = 'div',
  stagger = 0.08,
  delayChildren = 0,
}: BaseProps & { stagger?: number; delayChildren?: number }) {
  const Comp = TAGS[as] as typeof motion.div
  return (
    <Comp
      className={className}
      variants={staggerContainer(stagger, delayChildren)}
      initial="hidden"
      whileInView="show"
      viewport={inViewport}
    >
      {children}
    </Comp>
  )
}

/** Элемент внутри <Stagger>. Тайминг наследуется от контейнера. */
export function StaggerItem({ children, className, as = 'div' }: BaseProps) {
  const reduced = usePrefersReducedMotion()
  const Comp = TAGS[as] as typeof motion.div
  return (
    <Comp className={className} variants={reduced ? fadeIn : fadeUp}>
      {children}
    </Comp>
  )
}
