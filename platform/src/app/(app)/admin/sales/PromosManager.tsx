'use client'
import { useState, useTransition, type ReactNode } from 'react'
import { createPromoAction, updatePromoAction, setPromoActiveAction } from '@/app/actions/admin'
import { cn } from '@/lib/cn'
import { isoToLocalInput, localInputToIso, inputCls } from './datetime'

export type PromoRow = {
  id: string
  code: string
  percentOff: number
  maxUses: number | null
  usedCount: number
  expiresAt: string | null
  active: boolean
  note: string | null
}

export function PromosManager({ promos }: { promos: PromoRow[] }) {
  return (
    <div className="flex flex-col gap-3">
      {promos.length === 0 && <p className="text-sm text-muted">Промокодов пока нет.</p>}
      {promos.map((p) => (
        <PromoForm key={p.id} initial={p} />
      ))}
      <details className="rounded-card border border-dashed border-border p-4">
        <summary className="cursor-pointer text-sm text-accent-text">+ Новый промокод</summary>
        <div className="mt-3">
          <PromoForm />
        </div>
      </details>
    </div>
  )
}

function PromoForm({ initial }: { initial?: PromoRow }) {
  const isEdit = !!initial
  const [code, setCode] = useState(initial?.code ?? '')
  const [percentOff, setPercentOff] = useState(String(initial?.percentOff ?? 10))
  const [maxUses, setMaxUses] = useState(initial?.maxUses != null ? String(initial.maxUses) : '')
  const [expiresAt, setExpiresAt] = useState(isoToLocalInput(initial?.expiresAt))
  const [note, setNote] = useState(initial?.note ?? '')
  const [active, setActive] = useState(initial?.active ?? true)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()

  const save = () =>
    start(async () => {
      setMsg(null)
      try {
        const payload = {
          code,
          percentOff: Number(percentOff),
          maxUses: maxUses.trim() === '' ? null : Number(maxUses),
          expiresAt: localInputToIso(expiresAt),
          note: note.trim() === '' ? null : note,
          active,
        }
        if (isEdit) {
          await updatePromoAction({ id: initial!.id, ...payload })
        } else {
          await createPromoAction(payload)
          setCode('')
          setPercentOff('10')
          setMaxUses('')
          setExpiresAt('')
          setNote('')
        }
        setMsg({ kind: 'ok', text: 'Сохранено' })
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
      }
    })

  const toggle = () =>
    start(async () => {
      setMsg(null)
      const next = !active
      try {
        await setPromoActiveAction({ id: initial!.id, active: next })
        setActive(next)
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
      }
    })

  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Код (хранится в UPPERCASE)">
          <input value={code} onChange={(e) => setCode(e.target.value)} className={cn(inputCls, 'uppercase')} />
        </Field>
        <Field label="Скидка, %">
          <input inputMode="numeric" value={percentOff} onChange={(e) => setPercentOff(e.target.value)} className={cn(inputCls, 'tabular-nums')} />
        </Field>
        <Field label="Лимит использований (пусто = без лимита)">
          <input inputMode="numeric" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} className={cn(inputCls, 'tabular-nums')} />
        </Field>
        <Field label="Действует до (необязательно)">
          <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Заметка (необязательно)">
          <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
        </Field>
        {isEdit && (
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Использований</span>
            <span className="tabular-nums">
              {initial!.usedCount}
              {initial!.maxUses != null ? ` / ${initial!.maxUses}` : ''}
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-btn bg-accent px-4 py-2 text-sm text-on-accent shadow-glow disabled:opacity-60"
        >
          {pending ? '…' : isEdit ? 'Сохранить' : 'Создать'}
        </button>
        {isEdit && (
          <button
            type="button"
            onClick={toggle}
            disabled={pending}
            className={cn(
              'rounded-btn px-3 py-1.5 text-xs font-medium disabled:opacity-60',
              active ? 'border border-accent/40 bg-accent/12 text-accent-text' : 'border border-border text-muted',
            )}
          >
            {active ? 'Активен · выключить' : 'Выключен · включить'}
          </button>
        )}
        {msg && <span className={msg.kind === 'ok' ? 'text-sm text-accent-text' : 'text-sm text-red-500'}>{msg.text}</span>}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      {children}
    </label>
  )
}
