import { readFileSync } from 'node:fs'
import type { Metadata } from 'next'
import Link from 'next/link'
import { parseCourse, type ParsedModule, type ParsedTopic } from '@/lib/course-parser'
import { resolveCourseMdPath } from '@/lib/course-path'
import { Footer } from '@/components/marketing/Footer'

export const metadata: Metadata = {
  title: 'Программа курса «ML-инженер с нуля» — 12 модулей, 72 недели',
  description:
    'Полный план курса: 12 модулей и 72 недели с темами, практикой, чекпоинтами и ресурсами. От окружения и Python до LLM-инженерии, MLOps и найма.',
}

// Читаем course.md на запрос: build не должен зависеть от наличия файла (в Docker
// при чистой сборке подставляется заглушка), а на рантайме файл гарантированно есть.
export const dynamic = 'force-dynamic'

const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-btn bg-accent px-5 py-3 text-sm font-medium text-on-accent shadow-glow transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-glow-strong'
const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-btn border border-border bg-surface px-5 py-3 text-sm font-medium text-text transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:text-accent-text'

const pad2 = (n: number) => String(n).padStart(2, '0')
const isFlagship = (m: ParsedModule) => m.artifact.includes('флагман')

function loadModules(): ParsedModule[] | null {
  try {
    return parseCourse(readFileSync(resolveCourseMdPath(), 'utf8'))
  } catch {
    return null
  }
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-eyebrow text-muted">
      <span aria-hidden className="h-px w-6 bg-accent" />
      {children}
    </span>
  )
}

function ProgramHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
      <div className="content-wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="text-sm text-muted transition-colors hover:text-text">
          <span aria-hidden>←</span> <span className="text-accent-text">ml</span>-курс
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/#pricing" className="hidden text-sm text-muted transition-colors hover:text-text sm:inline">
            Тарифы
          </Link>
          <Link
            href="/register"
            className="rounded-btn bg-accent px-4 py-2 text-sm font-medium text-on-accent shadow-glow transition-all hover:-translate-y-0.5 hover:bg-accent-hover"
          >
            Начать бесплатно
          </Link>
        </div>
      </div>
    </header>
  )
}

function WeekCard({ t }: { t: ParsedTopic }) {
  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card">
      <h4 className="text-[15px] font-semibold leading-snug text-text">
        Неделя {t.order} · {t.title}
      </h4>

      <dl className="mt-3 flex flex-col gap-2 text-[13px] leading-relaxed">
        <div>
          <dt className="inline text-muted">Тема. </dt>
          <dd className="inline text-text/90">{t.theme}</dd>
        </div>
        <div>
          <dt className="inline text-muted">Практика. </dt>
          <dd className="inline text-text/90">{t.practice}</dd>
        </div>
      </dl>

      {t.resources.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] uppercase tracking-eyebrow text-muted">Ресурсы</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {t.resources.map((r, i) => (
              <li key={`${r.url}-${i}`}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12.5px] text-accent-text transition-colors hover:text-accent-hover hover:underline"
                >
                  {r.label} <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2.5 border-t border-border pt-3">
        <span
          aria-hidden
          className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border border-accent/60"
        />
        <p className="text-[12.5px] leading-snug text-text/90">
          <span className="text-muted">Чекпоинт. </span>
          {t.checkpointText}
        </p>
      </div>
    </article>
  )
}

function ModuleBlock({ m }: { m: ParsedModule }) {
  const flagship = isFlagship(m)
  return (
    <section id={m.slug} className="scroll-mt-24">
      <div className="content-wrap border-t border-border pt-12">
        <div className="flex items-start gap-4">
          <span
            className={
              flagship
                ? 'grid h-11 w-11 shrink-0 place-items-center rounded-btn bg-accent font-mono text-lg font-bold text-on-accent'
                : 'grid h-11 w-11 shrink-0 place-items-center rounded-btn bg-surface2 font-mono text-lg font-bold text-accent-text'
            }
          >
            {m.order}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-[11px] uppercase tracking-eyebrow text-muted">
                Модуль {m.order} · нед. {m.weeks}
              </span>
              {flagship && (
                <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-eyebrow text-accent-text">
                  Флагман
                </span>
              )}
            </div>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight text-text">{m.title}</h3>
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-muted">{m.goal}</p>
        {m.artifact && (
          <p className="mt-2 text-[13px] text-muted">
            <span className="text-muted/70">Артефакт:</span>{' '}
            <span className="text-text/90">{m.artifact}</span>
          </p>
        )}

        {m.aiNote && (
          <div className="mt-5 flex gap-3 rounded-btn border-l-2 border-accent/60 bg-surface px-4 py-3">
            <span className="shrink-0 pt-0.5 font-mono text-[11px] uppercase tracking-eyebrow text-accent-text">
              AI
            </span>
            <p className="text-[13px] leading-relaxed text-muted">{m.aiNote}</p>
          </div>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {m.topics.map((t) => (
            <WeekCard key={t.slug} t={t} />
          ))}
        </div>
      </div>
    </section>
  )
}

function ProgramUnavailable() {
  return (
    <main className="content-wrap flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24 text-center">
      <Eyebrow>ПРОГРАММА</Eyebrow>
      <h1 className="text-3xl font-semibold tracking-tight">Программа временно недоступна</h1>
      <p className="max-w-md text-muted">Мы уже чиним. А начать можно прямо сейчас — с бесплатного тарифа.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link href="/register" className={btnPrimary}>
          Начать бесплатно
        </Link>
        <Link href="/" className={btnSecondary}>
          На главную
        </Link>
      </div>
    </main>
  )
}

export default function ProgramPage() {
  const modules = loadModules()

  if (!modules) {
    return (
      <>
        <ProgramHeader />
        <ProgramUnavailable />
        <Footer />
      </>
    )
  }

  const totalWeeks = modules.reduce((sum, m) => sum + m.topics.length, 0)

  return (
    <>
      <ProgramHeader />

      <div className="relative z-10">
        <main>
          {/* Интро */}
          <section className="content-wrap pb-4 pt-14 sm:pt-20">
            <Eyebrow>ПРОГРАММА</Eyebrow>
            <h1 className="mt-4 max-w-3xl text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.05] tracking-tight">
              Полная программа курса
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
              {modules.length} модулей · {totalWeeks} недели · 1100–1400 часов практики. Каждая неделя — тема,
              ресурсы, практика и чекпоинт. Пока чекпоинт не закрыт, неделя не пройдена.
            </p>
          </section>

          {/* Якорная навигация по модулям */}
          <nav aria-label="Модули курса" className="content-wrap mt-10">
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((m) => (
                <li key={m.slug}>
                  <a
                    href={`#${m.slug}`}
                    className="flex items-baseline gap-3 rounded-btn border border-border bg-surface px-4 py-3 text-sm text-text transition-colors hover:border-accent/50 hover:text-accent-text"
                  >
                    <span className="font-mono text-accent-text/80">{pad2(m.order)}</span>
                    <span className="min-w-0 truncate">{m.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Модули */}
          <div className="mt-16 flex flex-col gap-14 pb-4">
            {modules.map((m) => (
              <ModuleBlock key={m.slug} m={m} />
            ))}
          </div>

          {/* Нижний CTA к тарифам */}
          <section className="content-wrap py-20">
            <div className="relative overflow-hidden rounded-card border border-accent/40 bg-surface p-8 text-center shadow-glow sm:p-12">
              <div className="accent-radial pointer-events-none absolute inset-x-0 -top-10 h-72" />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="text-[clamp(1.6rem,4vw,2.4rem)] font-semibold tracking-tight">Готов начать?</h2>
                <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
                  Неделя 0 — бесплатно: окружение, аккаунты и публичный learning-репозиторий. Сопровождение
                  подключишь с любой недели.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/register" className={btnPrimary}>
                    Начать бесплатно
                  </Link>
                  <Link href="/#pricing" className={btnSecondary}>
                    Тарифы и сопровождение
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  )
}
