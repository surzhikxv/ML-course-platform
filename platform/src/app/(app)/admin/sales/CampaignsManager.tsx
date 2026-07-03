'use client'
import { useState, useTransition, type ReactNode } from 'react'
import { createCampaignAction, updateCampaignAction, setCampaignActiveAction } from '@/app/actions/admin'
import { cn } from '@/lib/cn'
import { isoToLocalInput, localInputToIso, inputCls } from './datetime'

export type CampaignRow = {
  id: string
  name: string
  percentOff: number
  startsAt: string | null
  endsAt: string
  active: boolean
}

export function CampaignsManager({ campaigns }: { campaigns: CampaignRow[] }) {
  return (
    <div className="flex flex-col gap-3">
      {campaigns.length === 0 && <p className="text-sm text-muted">Кампаний пока нет.</p>}
      {campaigns.map((c) => (
        <CampaignForm key={c.id} initial={c} />
      ))}
      <details className="rounded-card border border-dashed border-border p-4">
        <summary className="cursor-pointer text-sm text-accent-text">+ Новая кампания</summary>
        <div className="mt-3">
          <CampaignForm />
        </div>
      </details>
    </div>
  )
}

function CampaignForm({ initial }: { initial?: CampaignRow }) {
  const isEdit = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [percentOff, setPercentOff] = useState(String(initial?.percentOff ?? 30))
  const [startsAt, setStartsAt] = useState(isoToLocalInput(initial?.startsAt))
  const [endsAt, setEndsAt] = useState(isoToLocalInput(initial?.endsAt ?? null))
  const [active, setActive] = useState(initial?.active ?? true)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()

  const save = () =>
    start(async () => {
      setMsg(null)
      try {
        const payload = {
          name,
          percentOff: Number(percentOff),
          startsAt: localInputToIso(startsAt),
          endsAt: localInputToIso(endsAt),
          active,
        }
        if (isEdit) {
          await updateCampaignAction({ id: initial!.id, ...payload })
        } else {
          await createCampaignAction(payload)
          setName('')
          setPercentOff('30')
          setStartsAt('')
          setEndsAt('')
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
        await setCampaignActiveAction({ id: initial!.id, active: next })
        setActive(next)
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
      }
    })

  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Название">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Скидка, %">
          <input inputMode="numeric" value={percentOff} onChange={(e) => setPercentOff(e.target.value)} className={cn(inputCls, 'tabular-nums')} />
        </Field>
        <Field label="Начало (необязательно)">
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Окончание">
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputCls} />
        </Field>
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
            {active ? 'Активна · выключить' : 'Выключена · включить'}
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
