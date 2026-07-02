'use client'
import { useEffect } from 'react'
import Lenis from 'lenis'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

let lenisInstance: Lenis | null = null

// Высота sticky-навбара — на неё смещаем якорный скролл, чтобы заголовок не
// уезжал под шапку.
const NAV_OFFSET = -76

/**
 * Инициализирует Lenis (плавный инерционный скролл) на всё время жизни shell.
 * При prefers-reduced-motion Lenis не запускается — остаётся нативный скролл.
 */
export function useLenis(): void {
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    if (reduced) return

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })
    lenisInstance = lenis

    let raf = 0
    const loop = (time: number) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      lenisInstance = null
    }
  }, [reduced])
}

/** Плавно проскроллить к секции по id. Работает и без Lenis (reduced-motion). */
export function scrollToId(id: string): void {
  const el = document.getElementById(id)
  if (!el) return

  if (lenisInstance) {
    lenisInstance.scrollTo(el, { offset: NAV_OFFSET })
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + NAV_OFFSET
    window.scrollTo({ top, behavior: 'auto' })
    el.focus?.({ preventScroll: true })
  }
}
