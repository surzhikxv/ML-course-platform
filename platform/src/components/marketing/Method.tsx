import { METHOD } from './content'
import { Section } from '@/components/Section'
import { SectionHeading, Eyebrow } from '@/components/ui'
import { Reveal, Stagger, StaggerItem } from '@/components/Reveal'
import { Parallax } from '@/components/Parallax'
import { WindowFrame } from '@/components/mockups'

/** Как одна неделя выглядит в личном кабинете (пример — неделя 3 из course.md). */
function WeekCardMock({ className }: { className?: string }) {
  const rows: { label: string; value: string }[] = [
    { label: 'Тема', value: 'if / elif / else, булева логика, циклы for и while.' },
    { label: 'Ресурсы', value: 'CS50P, лекции 1–2 · Exercism, трек Python' },
    { label: 'Практика', value: 'Problem Sets 1–2, «угадай число», FizzBuzz и три его вариации.' },
  ]
  return (
    <WindowFrame label="личный кабинет · неделя 3" variant="browser" className={className}>
      <div className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-text">Неделя 3 · Условия и циклы</p>
          <span className="shrink-0 font-mono text-[11px] text-muted">03 / 72</span>
        </div>

        <dl className="mt-4 flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[4.5rem_1fr] gap-3">
              <dt className="text-[11px] uppercase tracking-eyebrow text-muted">{r.label}</dt>
              <dd className="text-[12.5px] leading-relaxed text-text/90">{r.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex items-start gap-2.5 rounded-btn border border-accent/40 bg-accent/[0.06] px-3 py-2.5">
          <span
            aria-hidden
            className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border border-accent/70"
          />
          <div>
            <p className="text-[12.5px] font-medium leading-snug text-text">
              Чекпоинт: FizzBuzz с изменёнными условиями пишешь за 15 минут без подсказок.
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted">чекпоинт не отмечен — неделя открыта</p>
          </div>
        </div>
      </div>
    </WindowFrame>
  )
}

export function Method() {
  const { ai } = METHOD

  return (
    <Section id="method" labelledBy="method-title">
      <div className="content-wrap">
        <SectionHeading
          eyebrow={METHOD.eyebrow}
          title={METHOD.title}
          subtitle={METHOD.subtitle}
          titleId="method-title"
        />

        {/* Цикл недели + мокап карточки из личного кабинета */}
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-12">
          <Stagger as="ul" className="flex flex-col">
            {METHOD.steps.map((s, i) => (
              <StaggerItem
                as="li"
                key={s.k}
                className="relative flex gap-4 pb-7 last:pb-0"
              >
                {/* Соединительная линия между шагами */}
                {i < METHOD.steps.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-[15px] top-9 h-[calc(100%-1.5rem)] w-px bg-border"
                  />
                )}
                <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-accent/50 bg-surface font-mono text-[13px] text-accent-text">
                  {i + 1}
                </span>
                <div className="pt-0.5">
                  <h3 className="text-base font-semibold text-text">{s.k}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <Reveal className="lg:pt-2">
            <Parallax distance={28}>
              <WeekCardMock className="rotate-[0.5deg]" />
            </Parallax>
          </Reveal>
        </div>

        {/* Принципы: 30/70, английский, привычки */}
        <Stagger as="ul" className="mt-14 grid gap-4 md:grid-cols-3">
          {METHOD.principles.map((p) => (
            <StaggerItem
              as="li"
              key={p.title}
              className="rounded-card border border-border bg-surface p-6 shadow-card"
            >
              <h3 className="text-base font-semibold text-text">{p.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{p.body}</p>
            </StaggerItem>
          ))}
        </Stagger>

        {/* Правила работы с AI — уникальная методическая деталь */}
        <Reveal className="mt-6 overflow-hidden rounded-card border border-accent/40 bg-surface p-7 shadow-glow sm:p-10">
          <div className="accent-radial pointer-events-none absolute -right-20 -top-24 h-72 w-72" />
          <div className="relative">
            <Eyebrow>{ai.eyebrow}</Eyebrow>
            <h3 className="mt-4 text-[clamp(1.4rem,3.2vw,2rem)] font-semibold tracking-tight text-text">
              {ai.title}
            </h3>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{ai.lead}</p>

            <Stagger as="ul" className="mt-8 grid gap-4 md:grid-cols-3">
              {ai.modes.map((m) => (
                <StaggerItem as="li" key={m.n} className="rounded-card border border-border bg-bg/50 p-5">
                  <span className="font-mono text-sm text-accent-text">{m.n}</span>
                  <h4 className="mt-2 text-[15px] font-semibold text-text">{m.title}</h4>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{m.body}</p>
                </StaggerItem>
              ))}
            </Stagger>

            <div className="mt-8 flex gap-3 rounded-btn border-l-2 border-accent bg-bg/40 px-4 py-3">
              <span aria-hidden className="select-none font-mono text-accent-text">
                //
              </span>
              <p className="text-sm leading-relaxed text-text/90">{ai.taboo}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
