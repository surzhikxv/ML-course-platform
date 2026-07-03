'use client'
import type { Offer } from '@/lib/offer'
import { formatRub } from '@/lib/format'
import { PRICING } from './content'
import { Section } from '@/components/Section'
import { SectionHeading, Button } from '@/components/ui'
import { Reveal } from '@/components/Reveal'
import { CountdownTimer } from './CountdownTimer'
import { ApplyForm } from './ApplyForm'

const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

/** «31 июля» — день и месяц в МСК (UTC+3), детерминированно. */
function formatDayMonthMsk(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 3 * 3_600_000)
  return `${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}`
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden className="mt-0.5 shrink-0 text-accent-text">
      <path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Pricing({ offer }: { offer: Offer }) {
  const self = offer.tiers.find((t) => t.id === 'self')
  const guided = offer.tiers.find((t) => t.id === 'guided')
  const { campaign, basePriceRub, finalPriceRub } = offer.guided
  const cohort = offer.cohort

  const selfTitle = self?.title ?? PRICING.self.fallbackTitle
  const guidedTitle = guided?.title ?? PRICING.guided.fallbackTitle

  return (
    <Section id="pricing" labelledBy="pricing-title">
      <div className="content-wrap">
        <SectionHeading
          eyebrow={PRICING.eyebrow}
          title={PRICING.title}
          subtitle={PRICING.subtitle}
          titleId="pricing-title"
        />

        <div className="mt-12 grid items-start gap-5 lg:grid-cols-2">
          {/* Тариф self — бесплатно, самостоятельно */}
          <Reveal className="flex h-full flex-col rounded-card border border-border bg-surface p-7 shadow-card">
            <h3 className="text-lg font-semibold text-text">{selfTitle}</h3>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-[clamp(2rem,5vw,2.6rem)] font-semibold leading-none text-text">
                {PRICING.self.price}
              </span>
              <span className="text-[13px] text-muted">{PRICING.self.priceNote}</span>
            </div>

            <ul className="mt-6 flex flex-1 flex-col gap-3">
              {PRICING.self.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[13.5px] leading-relaxed text-text/90">
                  <Check />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7">
              <Button href="/register" variant="secondary" className="w-full">
                {PRICING.self.cta}
              </Button>
            </div>
          </Reveal>

          {/* Тариф guided — с сопровождением, цена + скидка + таймер + форма */}
          <Reveal className="relative flex h-full flex-col overflow-hidden rounded-card border border-accent/45 bg-surface p-7 shadow-glow">
            <div className="accent-radial pointer-events-none absolute -right-16 -top-20 h-56 w-56" />

            <div className="relative">
              <h3 className="text-lg font-semibold text-text">{guidedTitle}</h3>

              {/* Цена: со скидкой (если кампания активна) или базовая */}
              <div className="mt-4">
                {campaign ? (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-[clamp(2rem,5vw,2.6rem)] font-semibold leading-none text-text">
                        {formatRub(finalPriceRub)}
                      </span>
                      <s className="text-lg text-muted/70 decoration-accent/50">{formatRub(basePriceRub)}</s>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-eyebrow text-accent-text">
                        −{campaign.percentOff}% до {formatDayMonthMsk(campaign.endsAt)}
                      </span>
                      <span className="text-[12.5px] text-muted">
                        до конца скидки{' '}
                        <CountdownTimer endsAt={campaign.endsAt} className="font-medium text-text/90" />
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-[clamp(2rem,5vw,2.6rem)] font-semibold leading-none text-text">
                    {formatRub(basePriceRub)}
                  </span>
                )}
              </div>

              {/* Поток и честный счётчик мест */}
              {cohort && (
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  {cohort.seatsLeft > 0 ? (
                    <>
                      {cohort.title} · старт {formatDayMonthMsk(cohort.startsAt)} · свободно{' '}
                      <span className="font-medium text-text">{cohort.seatsLeft}</span> из {cohort.seatsTotal} мест
                    </>
                  ) : (
                    <>
                      {cohort.title} · старт {formatDayMonthMsk(cohort.startsAt)} · мест нет — только лист ожидания
                    </>
                  )}
                </p>
              )}

              <ul className="mt-6 flex flex-col gap-3">
                {PRICING.guided.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-[13.5px] leading-relaxed text-text/90">
                    <Check />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 border-t border-border pt-6">
                <h4 className="text-sm font-semibold text-text">{PRICING.guided.formTitle}</h4>
                <div className="mt-4">
                  <ApplyForm note={PRICING.guided.formNote} />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}
