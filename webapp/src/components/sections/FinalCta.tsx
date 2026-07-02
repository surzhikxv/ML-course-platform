import { FINAL_CTA, PROGRAM_URL } from '../../lib/content'
import { Section } from '../Section'
import { Eyebrow, CtaScroll, CtaLink } from '../ui'
import { Reveal } from '../Reveal'
import { WavyUnderline } from '../WavyUnderline'

export function FinalCta() {
  const programExternal = PROGRAM_URL.startsWith('http')

  return (
    <Section id="action" labelledBy="action-title" className="pb-28">
      <div className="content-wrap">
        <Reveal className="relative overflow-hidden rounded-card border border-border bg-surface px-6 py-16 text-center shadow-card sm:px-10 sm:py-20">
          <div className="accent-radial pointer-events-none absolute inset-x-0 -top-10 h-96" />

          <div className="relative mx-auto max-w-2xl">
            <div className="flex justify-center">
              <Eyebrow>{FINAL_CTA.eyebrow}</Eyebrow>
            </div>

            <h2
              id="action-title"
              className="mx-auto mt-5 inline-block text-[clamp(2rem,6vw,3.6rem)] font-semibold leading-[1.05] tracking-tight"
            >
              <span className="relative inline-block">
                {FINAL_CTA.title}
                <WavyUnderline delay={0.2} />
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              {FINAL_CTA.body}
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <CtaScroll target="blocks">{FINAL_CTA.primary}</CtaScroll>
              <CtaLink href={PROGRAM_URL} external={programExternal} variant="secondary">
                {FINAL_CTA.secondary}{' '}
                <span aria-hidden className="text-accent-text">
                  ↗
                </span>
              </CtaLink>
            </div>

            <p className="mx-auto mt-8 max-w-md text-[12.5px] leading-relaxed text-muted">
              <span aria-hidden className="mr-1.5 font-mono text-accent-text">
                #
              </span>
              {FINAL_CTA.note}
            </p>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
