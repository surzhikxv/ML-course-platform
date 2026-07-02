'use client'
import { motion } from 'motion/react'
import { HERO, PROGRAM_URL } from './content'
import { staggerContainer, wordReveal, fadeUp } from '@/lib/motion'
import { scrollToId } from '@/lib/hooks/useLenis'
import { Eyebrow, Button } from '@/components/ui'
import { WavyUnderline } from '@/components/WavyUnderline'
import { IdeMock } from '@/components/mockups'
import { Parallax } from '@/components/Parallax'

/** Одно слово в masked-reveal: маска overflow-hidden + выезжающий inner. */
function Word({ children, accent }: { children: string; accent?: boolean }) {
  return (
    <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
      <motion.span
        variants={wordReveal}
        className={accent ? 'inline-block text-accent-text' : 'inline-block'}
      >
        {children}
      </motion.span>
    </span>
  )
}

export function Hero() {
  const programExternal = PROGRAM_URL.startsWith('http')

  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-labelledby="hero-title"
      className="relative scroll-mt-24 pt-28 outline-none sm:pt-36"
    >
      <div className="accent-radial pointer-events-none absolute inset-x-0 -top-24 h-[520px]" />
      <div className="content-wrap relative grid items-center gap-12 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-28">
        {/* Левая колонка — текст */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Eyebrow>{HERO.eyebrow}</Eyebrow>
          </motion.div>

          <motion.h1
            id="hero-title"
            variants={staggerContainer(0.09, 0.15)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="mt-5 text-[clamp(2.6rem,8vw,5.2rem)] font-semibold leading-[1.02] tracking-tight"
          >
            <span className="block">
              <Word>ML-инженер</Word>
            </span>
            <span className="relative mt-1 inline-block">
              <span className="flex gap-[0.28em]">
                <Word accent>с</Word>
                <Word accent>нуля</Word>
              </span>
              <WavyUnderline delay={0.7} />
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="mt-7 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base"
          >
            {HERO.subtitle}
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Button href="/register">{HERO.primaryCta}</Button>
            <Button type="button" variant="secondary" onClick={() => scrollToId('blocks')}>
              Смотреть программу
            </Button>
            <Button href={PROGRAM_URL} external={programExternal} variant="secondary">
              {HERO.secondaryCta}{' '}
              <span aria-hidden className="text-accent-text transition-transform group-hover:translate-x-0.5">
                ↗
              </span>
            </Button>
          </motion.div>

          {/* Статы */}
          <motion.dl
            variants={staggerContainer(0.06, 0.35)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="mt-12 grid max-w-lg grid-cols-4 gap-3 border-t border-border pt-6"
          >
            {HERO.stats.map((s) => (
              <motion.div key={s.label} variants={fadeUp}>
                <dt className="text-2xl font-semibold text-text sm:text-3xl">{s.value}</dt>
                <dd className="mt-0.5 text-[11px] uppercase tracking-eyebrow text-muted">{s.label}</dd>
              </motion.div>
            ))}
          </motion.dl>
        </div>

        {/* Правая колонка — IDE-мокап с параллаксом */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="accent-radial pointer-events-none absolute -inset-6 -z-10" />
          <Parallax distance={30}>
            <IdeMock className="rotate-[0.6deg]" />
          </Parallax>
        </motion.div>
      </div>
    </section>
  )
}
