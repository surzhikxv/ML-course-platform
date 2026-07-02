import { MotionConfig } from 'motion/react'
import { ThemeProvider } from './components/ThemeProvider'
import { Navbar } from './components/Navbar'
import { Hero } from './components/sections/Hero'
import { Outcomes } from './components/sections/Outcomes'
import { Curriculum } from './components/sections/Curriculum'
import { Honest } from './components/sections/Honest'
import { Faq } from './components/sections/Faq'
import { FinalCta } from './components/sections/FinalCta'
import { Footer } from './components/sections/Footer'
import { useLenis } from './lib/useLenis'

function Shell() {
  useLenis()

  return (
    <>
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
          <Honest />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      {/* reducedMotion="user" — Framer сам глушит transform/layout при
          prefers-reduced-motion, сохраняя opacity. */}
      <MotionConfig reducedMotion="user">
        <Shell />
      </MotionConfig>
    </ThemeProvider>
  )
}
