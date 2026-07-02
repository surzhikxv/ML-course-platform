import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * «Оконная» рамка (браузер/IDE-хром) со скруглёнными углами и тенью. Внутрь
 * кладутся CSS-мокапы (никаких растровых картинок — тема-aware, чёткие на любом
 * DPI, дёшевы для параллакса).
 */
export function WindowFrame({
  label,
  variant = 'ide',
  children,
  className,
}: {
  label: string
  variant?: 'ide' | 'browser'
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-card border border-border bg-surface2 shadow-card',
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-border bg-surface px-3.5 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-[#e06c5a]/85" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e0b64d]/85" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#7fae6a]/85" />
        </span>
        {variant === 'browser' ? (
          <span className="ml-2 flex-1 truncate rounded-md bg-surface2 px-3 py-1 text-[11px] text-muted">
            {label}
          </span>
        ) : (
          <span className="ml-2 truncate text-[11px] text-muted">{label}</span>
        )}
      </div>
      {children}
    </div>
  )
}

/** IDE-мокап: своё self-attention из модуля 7 (свой трансформер). */
export function IdeMock({ className }: { className?: string }) {
  const lines: ReactNode[] = [
    <><span className="tok-com"># self-attention — модуль 7, свой трансформер</span></>,
    <><span className="tok-kw">import</span> torch</>,
    <><span className="tok-kw">import</span> torch.nn.functional <span className="tok-kw">as</span> F</>,
    <>&nbsp;</>,
    <><span className="tok-kw">def</span> <span className="tok-fn">attention</span>(q, k, v, mask=<span className="tok-kw">None</span>):</>,
    <>{'    '}d_k = q.<span className="tok-fn">size</span>(<span className="tok-num">-1</span>)</>,
    <>{'    '}scores = q @ k.<span className="tok-fn">transpose</span>(<span className="tok-num">-2</span>, <span className="tok-num">-1</span>) / d_k ** <span className="tok-num">0.5</span></>,
    <>{'    '}<span className="tok-kw">if</span> mask <span className="tok-kw">is not</span> <span className="tok-kw">None</span>:</>,
    <>{'        '}scores = scores.<span className="tok-fn">masked_fill</span>(mask == <span className="tok-num">0</span>, <span className="tok-num">-1e9</span>)</>,
    <>{'    '}weights = F.<span className="tok-fn">softmax</span>(scores, dim=<span className="tok-num">-1</span>)</>,
    <>{'    '}<span className="tok-kw">return</span> weights @ v</>,
  ]

  return (
    <WindowFrame label="attention.py" variant="ide" className={className}>
      <pre className="overflow-hidden px-4 py-3.5 text-[12.5px] leading-[1.7]">
        <code className="grid">
          {lines.map((ln, i) => (
            <span key={i} className="grid grid-cols-[1.6rem_1fr] gap-3">
              <span className="select-none text-right text-muted/50">{i + 1}</span>
              <span className="whitespace-pre text-text">{ln}</span>
            </span>
          ))}
        </code>
      </pre>
    </WindowFrame>
  )
}

/** Терминал: тесты → тренировка → сохранение чекпоинта. */
export function TerminalMock({ className }: { className?: string }) {
  return (
    <WindowFrame label="zsh — train" variant="ide" className={className}>
      <pre className="px-4 py-3.5 text-[12.5px] leading-[1.75] text-text">
        <code className="block whitespace-pre-wrap">
          <span className="tok-kw">$</span> pytest -q{'\n'}
          <span className="tok-str">..........</span> 42 passed <span className="tok-com">in 3.1s</span>
          {'\n'}
          <span className="tok-kw">$</span> python train.py --epochs 3{'\n'}
          <span className="tok-com">epoch 1</span>  loss <span className="tok-num">1.284</span>  val_acc <span className="tok-num">0.71</span>
          {'\n'}
          <span className="tok-com">epoch 2</span>  loss <span className="tok-num">0.842</span>  val_acc <span className="tok-num">0.83</span>
          {'\n'}
          <span className="tok-com">epoch 3</span>  loss <span className="tok-num">0.611</span>  val_acc <span className="tok-num">0.89</span>
          {'\n'}
          <span className="tok-str">✓</span> saved model.pt{'\n'}
          <span className="tok-kw">$</span>{' '}
          <span className="inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-accent align-middle animate-caret-blink" />
        </code>
      </pre>
    </WindowFrame>
  )
}

/** GitHub-карточка флагманского репозитория с мини-графом контрибуций. */
export function GithubCardMock({ className }: { className?: string }) {
  // Псевдо-граф активности: 7 строк × 12 недель, разная «яркость» акцента.
  const weeks = 12
  const rows = 7
  const cells: number[] = []
  for (let i = 0; i < weeks * rows; i++) {
    // Детерминированный «шум» без Math.random.
    const v = (i * 37 + ((i % 7) + 1) * 13) % 10
    cells.push(v)
  }
  const level = (v: number) =>
    v > 7 ? 'bg-accent' : v > 5 ? 'bg-accent/70' : v > 3 ? 'bg-accent/40' : v > 1 ? 'bg-accent/20' : 'bg-border/70'

  return (
    <WindowFrame label="github.com/you/llm-rag-service" variant="browser" className={className}>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-accent/15 text-sm font-bold text-accent-text">
            ml
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text">llm-rag-service</p>
            <p className="truncate text-[11px] text-muted">портфолио №4 · флагман</p>
          </div>
          <span className="ml-auto rounded-md border border-border px-2 py-1 text-[11px] text-muted">
            ★ 128
          </span>
        </div>

        <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
          RAG-сервис с faithfulness <span className="text-accent-text">0.87</span> на своём
          eval-сете. FastAPI · Docker · CI/CD.
        </p>

        <div className="mt-3 flex items-center gap-4 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Python
          </span>
          <span>MIT</span>
          <span>PRs · 24</span>
        </div>

        <div
          className="mt-4 grid gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
          aria-hidden
        >
          {cells.map((v, i) => (
            <span key={i} className={cn('aspect-square rounded-[2px]', level(v))} />
          ))}
        </div>
      </div>
    </WindowFrame>
  )
}
