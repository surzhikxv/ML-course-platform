'use client'
import { MotionConfig } from 'motion/react'
import type { Offer } from '@/lib/offer'
import { LenisRoot } from '@/components/LenisRoot'
import { Navbar } from './Navbar'
import { Hero } from './Hero'
import { Outcomes } from './Outcomes'
import { Curriculum } from './Curriculum'
import { Method } from './Method'
import { Honest } from './Honest'
import { Pricing } from './Pricing'
import { Faq } from './Faq'
import { FinalCta } from './FinalCta'
import { Footer } from './Footer'

/** Публичный лендинг (маркетинг) — на `/`. Тот же визуальный язык, что и кабинет. */
export function MarketingShell({ offer }: { offer: Offer }) {
  return (
    <MotionConfig reducedMotion="user">
      <LenisRoot />
      <a
        href="#main"
        className="sr-only rounded-btn focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent focus:shadow-glow"
      >
        Перейти к содержимому
      </a>
      <Navbar />
      <div className="relative z-10">
        <main id="main">
          <Hero />
          <Outcomes />
          <Curriculum />
          <Method />
          <Honest />
          <Pricing offer={offer} />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  )
}
