import { HONEST } from '../../lib/content'
import { Section } from '../Section'
import { Eyebrow } from '../ui'
import { Reveal, Stagger, StaggerItem } from '../Reveal'

export function Honest() {
  return (
    <Section id="honest" labelledBy="honest-title">
      <div className="content-wrap">
        <Reveal className="relative overflow-hidden rounded-card border border-accent/40 bg-surface p-7 shadow-glow sm:p-10">
          {/* Тёплый ореол в углу блока */}
          <div className="accent-radial pointer-events-none absolute -right-20 -top-24 h-72 w-72" />

          <div className="relative">
            <Eyebrow>{HONEST.eyebrow}</Eyebrow>
            <h2
              id="honest-title"
              className="mt-4 text-[clamp(1.7rem,4vw,2.6rem)] font-semibold tracking-tight"
            >
              {HONEST.title}
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
              {HONEST.lead}
            </p>

            <Stagger as="ul" className="mt-8 grid gap-4 md:grid-cols-3">
              {HONEST.doors.map((d, i) => (
                <StaggerItem
                  as="li"
                  key={d.title}
                  className="rounded-card border border-border bg-bg/50 p-5"
                >
                  <span className="font-mono text-sm text-accent-text">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-text">{d.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{d.body}</p>
                </StaggerItem>
              ))}
            </Stagger>

            <Reveal className="mt-8 flex gap-3 rounded-btn border-l-2 border-accent bg-bg/40 px-4 py-3">
              <span aria-hidden className="select-none font-mono text-accent-text">
                //
              </span>
              <p className="text-sm leading-relaxed text-text/90">{HONEST.note}</p>
            </Reveal>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
