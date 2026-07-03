'use client'
import { useState, useTransition } from 'react'
import { updateGuidedPriceAction } from '@/app/actions/admin'
import { formatRub } from '@/lib/format'
import { cn } from '@/lib/cn'
import { inputCls } from './datetime'

export function GuidedPriceForm({ priceRub }: { priceRub: number }) {
  const [value, setValue] = useState(String(priceRub))
  const [saved, setSaved] = useState(priceRub)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()

  const num = Number(value)
  const valid = value.trim() !== '' && Number.isInteger(num) && num >= 0

  const save = () =>
    start(async () => {
      setMsg(null)
      try {
        await updateGuidedPriceAction({ priceRub: num })
        setSaved(num)
        setMsg({ kind: 'ok', text: 'Сохранено' })
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
      }
    })

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-muted">Цена тарифа «С сопровождением», ₽</span>
        <input
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setMsg(null)
          }}
          className={cn(inputCls, 'w-48 tabular-nums')}
        />
      </label>
      <button
        type="button"
        onClick={save}
        disabled={pending || !valid || num === saved}
        className="rounded-btn bg-accent px-4 py-2 text-sm text-on-accent shadow-glow disabled:opacity-60"
      >
        {pending ? 'Сохранение…' : 'Сохранить'}
      </button>
      <span className="text-sm text-muted">
        Текущая: <span className="tabular-nums">{formatRub(saved)}</span>
      </span>
      {msg && <span className={msg.kind === 'ok' ? 'text-sm text-accent-text' : 'text-sm text-red-500'}>{msg.text}</span>}
    </div>
  )
}
