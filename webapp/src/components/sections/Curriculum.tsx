import { CURRICULUM, type Module } from '../../lib/content'
import { cn } from '../../lib/cn'
import { Section } from '../Section'
import { SectionHeading } from '../ui'
import { Reveal, Stagger, StaggerItem } from '../Reveal'
import { Parallax } from '../Parallax'
import { TerminalMock, GithubCardMock } from '../mockups'

function ModuleCard({ m }: { m: Module }) {
  return (
    <StaggerItem
      as="li"
      className={cn(
        'group relative flex flex-col rounded-card border p-5 shadow-card transition-all duration-300 hover:-translate-y-1',
        m.flagship
          ? 'border-accent/45 bg-surface shadow-glow hover:shadow-glow-strong'
          : 'border-border bg-surface hover:border-accent/40 hover:shadow-card-hover',
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'grid h-9 w-9 place-items-center rounded-btn font-mono text-sm font-bold',
            m.flagship ? 'bg-accent text-on-accent' : 'bg-surface2 text-accent-text',
          )}
        >
          {m.n}
        </span>
        {m.flagship ? (
          <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-eyebrow text-accent-text">
            Флагман
          </span>
        ) : (
          <span className="text-[11px] uppercase tracking-eyebrow text-muted">{m.weeks}</span>
        )}
      </div>

      <h3 className="mt-4 text-base font-semibold leading-snug text-text">{m.title}</h3>
      {m.flagship && (
        <span className="mt-1 text-[11px] uppercase tracking-eyebrow text-muted">{m.weeks}</span>
      )}
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted">{m.goal}</p>

      <div className="mt-4 flex items-start gap-2 border-t border-border pt-3">
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          aria-hidden
          className="mt-0.5 shrink-0 text-accent-text"
        >
          <path
            d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5v-9z M4 7.5 12 11l8-3.5 M12 11v9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[12.5px] leading-snug text-text/90">{m.artifact}</span>
      </div>
    </StaggerItem>
  )
}

export function Curriculum() {
  return (
    <Section id="blocks" labelledBy="blocks-title">
      <div className="content-wrap">
        <SectionHeading
          eyebrow={CURRICULUM.eyebrow}
          title={CURRICULUM.title}
          subtitle={CURRICULUM.subtitle}
          titleId="blocks-title"
        />

        <Stagger
          as="ul"
          stagger={0.05}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {CURRICULUM.modules.map((m) => (
            <ModuleCard key={m.n} m={m} />
          ))}
        </Stagger>

        {/* Витрина артефактов: что реально показываешь на найме */}
        <Reveal className="mt-20">
          <p className="text-[11px] uppercase tracking-eyebrow text-muted">
            <span className="mr-2 inline-block h-px w-6 translate-y-[-3px] bg-accent align-middle" />
            Что показываешь на найме
          </p>
        </Reveal>
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
          <Reveal>
            <Parallax distance={26}>
              <TerminalMock />
            </Parallax>
          </Reveal>
          <Reveal className="lg:mt-10">
            <Parallax distance={40}>
              <GithubCardMock />
            </Parallax>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}
