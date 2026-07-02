import { OUTCOMES } from './content'
import { Section } from '@/components/Section'
import { SectionHeading } from '@/components/ui'
import { Stagger, StaggerItem } from '@/components/Reveal'

export function Outcomes() {
  return (
    <Section id="outcomes" labelledBy="outcomes-title">
      <div className="content-wrap">
        <SectionHeading eyebrow={OUTCOMES.eyebrow} title={OUTCOMES.title} titleId="outcomes-title" />

        <Stagger as="ul" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OUTCOMES.items.map((item) => (
            <StaggerItem
              as="li"
              key={item.k}
              className="group relative flex flex-col rounded-card border border-border bg-surface p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
            >
              <span className="font-mono text-sm text-accent-text/80">{item.k}</span>
              <h3 className="mt-3 text-lg font-semibold leading-snug text-text">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </Section>
  )
}
