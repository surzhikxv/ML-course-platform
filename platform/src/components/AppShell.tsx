'use client'
import type { ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { LenisRoot } from '@/components/LenisRoot'
import { AppNav } from '@/components/AppNav'

/** Клиентский shell кабинета: motion-конфиг, Lenis, навбар. */
export function AppShell({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LenisRoot />
      <AppNav isAdmin={isAdmin} />
      <div className="relative z-10 min-h-dvh pt-16">
        <main className="content-wrap py-10 sm:py-14">{children}</main>
      </div>
    </MotionConfig>
  )
}
