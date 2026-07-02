import type { Variants } from 'motion/react'
import { EASE_OUT, DUR, REVEAL_Y } from '../theme/tokens'

/**
 * Общие Framer-варианты. Анимируем только opacity/transform ради 60fps.
 * Крупные движения глушатся на уровне компонентов через usePrefersReducedMotion.
 */

/** Контейнер со стаггером детей (сетки карточек). */
export const staggerContainer = (stagger = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: {
    transition: { staggerChildren: stagger, delayChildren },
  },
})

/** Появление снизу вверх: opacity 0→1, y 28→0. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: REVEAL_Y },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DUR.base, ease: EASE_OUT },
  },
}

/** Мягкое появление без движения (для reduced-motion — мгновенно). */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: DUR.fast, ease: EASE_OUT } },
}

/** Пословный masked-reveal заголовка героя. */
export const wordReveal: Variants = {
  hidden: { opacity: 0, y: '105%' },
  show: {
    opacity: 1,
    y: '0%',
    transition: { duration: DUR.slow, ease: EASE_OUT },
  },
}

/** Общий viewport-конфиг: триггер один раз, чуть раньше центра. */
export const inViewport = { once: true, margin: '-15% 0px -15% 0px' } as const
