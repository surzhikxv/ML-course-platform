'use client'
import { useEffect, useState } from 'react'

/**
 * Возвращает id секции, которая сейчас активна (ближе всего к верху вьюпорта
 * с учётом шапки). Используется навбаром для scroll-spy и переезда подчёркивания.
 */
export function useScrollSpy(ids: readonly string[], offset = 96): string {
  const [active, setActive] = useState<string>(ids[0] ?? '')

  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (sections.length === 0) return

    let ticking = false
    const compute = () => {
      ticking = false
      const line = offset + 1
      let current = sections[0].id
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= line) {
          current = el.id
        }
      }
      // У самого низа страницы подсвечиваем последнюю секцию.
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
        current = sections[sections.length - 1].id
      }
      setActive((prev) => (prev === current ? prev : current))
    }

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(compute)
    }

    compute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ids, offset])

  return active
}
