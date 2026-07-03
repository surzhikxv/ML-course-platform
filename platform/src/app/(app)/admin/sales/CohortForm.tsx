'use client'
import { useState, useTransition, type ReactNode } from 'react'
import { saveCohortAction } from '@/app/actions/admin'
import { cn } from '@/lib/cn'
import { isoToLocalInput, localInputToIso, inputCls } from './datetime'

export type CohortData = {
  id: string
  title: string
  startsAt: string
  seatsTotal: number
  active: boolean
  seatsLeft: number
} | null

export function CohortForm({ cohort }: { cohort: CohortData }) {
  const [title, setTitle] = useState(cohort?.title ?? 'Сентябрьский поток')
  const [startsAt, setStartsAt] = useState(isoToLocalInput(cohort?.startsAt ?? null))
  const [seatsTotal, setSeatsTotal] = useState(String(cohort?.seatsTotal ?? 20))
  const [active, setActive] = useState(cohort?.active ?? true)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()

  const save = () =>
    start(async () => {
      setMsg(null)
      try {
        await saveCohortAction({
          id: cohort?.id,
          title,
          startsAt: localInputToIso(startsAt),
          seatsTotal: Number(seatsTotal),
          active,
        })
        setMsg({ kind: 'ok', text: 'Сохранено' })
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
      }
    })

  return (
    <div className="flex flex-col gap-3">
      {cohort && (
        <p className="text-sm text-muted">
          Свободных мест сейчас: <span className="tabular-nums text-text">{cohort.seatsLeft}</span> из {cohort.seatsTotal}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Название потока">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Старт потока">
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Всего мест">
          <input inputMode="numeric" value={seatsTotal} onChange={(e) => setSeatsTotal(e.target.value)} className={cn(inputCls, 'tabular-nums')} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Активен (набор открыт)
        </label>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-btn bg-accent px-4 py-2 text-sm text-on-accent shadow-glow disabled:opacity-60"
        >
          {pending ? 'Сохранение…' : cohort ? 'Сохранить' : 'Создать поток'}
        </button>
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
