'use client'
import { motion } from 'motion/react'

/**
 * Волнистое подчёркивание активного пункта навбара. Обёрнуто в motion.span с
 * общим layoutId — Framer сам «переезжает» им между пунктами при scroll-spy.
 * Под prefers-reduced-motion переезд становится мгновенным (MotionConfig в shell).
 */
export function NavUnderline() {
  return (
    <motion.span
      layoutId="nav-underline"
      className="pointer-events-none absolute -bottom-1 left-0 h-[6px] w-full text-accent"
      transition={{ type: 'spring', stiffness: 480, damping: 40 }}
    >
      <svg
        viewBox="0 0 120 12"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        className="h-full w-full overflow-visible"
      >
        <path
          d="M2 7.5 C 16 2.5, 28 2, 42 6.5 S 68 12, 82 6.5 S 106 2, 118 6"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </motion.span>
  )
}
