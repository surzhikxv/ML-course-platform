'use client'
import { useState, useTransition } from 'react'
import { checkPromo, submitApplication, type PromoCheck } from '@/app/actions/apply'
import { formatRub } from '@/lib/format'
import { cn } from '@/lib/cn'

const PROMO_ERROR: Record<Exclude<PromoCheck, { ok: true }>['reason'], string> = {
  not_found: 'Промокод не найден.',
  expired: 'Срок действия промокода истёк.',
  exhausted: 'Промокод уже исчерпан.',
  inactive: 'Промокод недоступен.',
}

const inputCls =
  'w-full rounded-btn border border-border bg-bg/60 px-3.5 py-2.5 text-sm text-text placeholder:text-muted/70 transition-colors focus:border-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'ok' }
  | { kind: 'waitlist' }
  | { kind: 'error'; message: string }

export function ApplyForm({ note }: { note: string }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [comment, setComment] = useState('')
  const [website, setWebsite] = useState('') // honeypot — люди не заполняют

  const [promoOpen, setPromoOpen] = useState(false)
  const [promo, setPromo] = useState('')
  const [promoResult, setPromoResult] = useState<PromoCheck | null>(null)
  const [checkingPromo, startPromoCheck] = useTransition()

  const [state, setState] = useState<SubmitState>({ kind: 'idle' })
  const [submitting, startSubmit] = useTransition()

  const onCheckPromo = () => {
    const code = promo.trim()
    if (!code) return
    startPromoCheck(async () => {
      setPromoResult(await checkPromo(code))
    })
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    startSubmit(async () => {
      const res = await submitApplication({
        name,
        contact,
        comment: comment.trim() || undefined,
        promoCode: promo.trim() || undefined,
        website,
      })
      if (!res.ok) {
        setState({ kind: 'error', message: res.error })
        return
      }
      setState({ kind: res.waitlist ? 'waitlist' : 'ok' })
    })
  }

  if (state.kind === 'ok' || state.kind === 'waitlist') {
    const ok = state.kind === 'ok'
    return (
      <div className="rounded-card border border-accent/40 bg-bg/40 p-5" role="status" aria-live="polite">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-text"
          >
            <svg viewBox="0 0 20 20" width="13" height="13" fill="none">
              <path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-text">
              {ok ? 'Заявка принята' : 'Заявка в листе ожидания'}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              {ok
                ? 'Ответим на указанный контакт.'
                : 'Свободных мест сейчас нет — заявка записана. Напишем, если место освободится.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      {/* Honeypot: скрыт от людей, оставлять пустым */}
      <div aria-hidden className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="apply-website">Не заполняйте это поле</label>
        <input
          id="apply-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="apply-name" className="mb-1 block text-[13px] text-muted">
          Имя
        </label>
        <input
          id="apply-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Как к тебе обращаться"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="apply-contact" className="mb-1 block text-[13px] text-muted">
          Telegram или email
        </label>
        <input
          id="apply-contact"
          name="contact"
          type="text"
          required
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="@username или you@example.com"
          className={inputCls}
        />
      </div>

      {!promoOpen ? (
        <button
          type="button"
          onClick={() => setPromoOpen(true)}
          className="self-start text-[13px] text-accent-text transition-colors hover:text-accent-hover"
        >
          Есть промокод?
        </button>
      ) : (
        <div>
          <label htmlFor="apply-promo" className="mb-1 block text-[13px] text-muted">
            Промокод
          </label>
          <div className="flex gap-2">
            <input
              id="apply-promo"
              name="promoCode"
              type="text"
              value={promo}
              onChange={(e) => {
                setPromo(e.target.value)
                setPromoResult(null)
              }}
              placeholder="WELCOME10"
              className={cn(inputCls, 'uppercase')}
            />
            <button
              type="button"
              onClick={onCheckPromo}
              disabled={checkingPromo || !promo.trim()}
              className="shrink-0 rounded-btn border border-border bg-surface px-4 py-2.5 text-sm text-text transition-colors hover:border-accent/60 hover:text-accent-text disabled:opacity-50"
            >
              {checkingPromo ? 'Проверяю…' : 'Проверить'}
            </button>
          </div>
          {promoResult && (
            <p className={cn('mt-1.5 text-[12.5px]', promoResult.ok ? 'text-accent-text' : 'text-muted')}>
              {promoResult.ok
                ? `Промокод применён: −${promoResult.percentOff}%. Итоговая цена — ${formatRub(promoResult.finalPriceRub)}.`
                : PROMO_ERROR[promoResult.reason]}
            </p>
          )}
        </div>
      )}

      <div>
        <label htmlFor="apply-comment" className="mb-1 block text-[13px] text-muted">
          Комментарий <span className="text-muted/60">— по желанию</span>
        </label>
        <textarea
          id="apply-comment"
          name="comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Вопрос, контекст, удобное время — что угодно"
          className={cn(inputCls, 'resize-none')}
        />
      </div>

      {state.kind === 'error' && (
        <p className="text-[13px] text-accent-hover" role="alert">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-1 inline-flex items-center justify-center rounded-btn bg-accent px-5 py-3 text-sm font-medium text-on-accent shadow-glow transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-glow-strong disabled:translate-y-0 disabled:opacity-60"
      >
        {submitting ? 'Отправляю…' : 'Оставить заявку'}
      </button>

      <p className="text-[12px] leading-relaxed text-muted">{note}</p>
    </form>
  )
}
