'use client'
import { useLenis } from '@/lib/hooks/useLenis'

/** Инициализирует Lenis для текущего shell. Ничего не рендерит. */
export function LenisRoot() {
  useLenis()
  return null
}
