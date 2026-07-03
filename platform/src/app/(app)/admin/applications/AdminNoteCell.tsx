'use client'
import { useState, useTransition } from 'react'
import { updateApplicationNoteAction } from '@/app/actions/admin'
import { cn } from '@/lib/cn'

/** Инлайн-редактирование заметки админа. Сохраняет по blur/Enter, если изменилось. */
export function AdminNoteCell({ id, note }: { id: string; note: string | null }) {
  const [value, setValue] = useState(note ?? '')
  const [saved, setSaved] = useState(note ?? '')
  const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle')
  const [pending, start] = useTransition()
  const dirty = value !== saved

  const save = () =>
    start(async () => {
      try {
        await updateApplicationNoteAction({ id, adminNote: value })
        setSaved(value)
        setState('ok')
      } catch {
        setState('err')
      }
    })

  return (
    <div className="flex items-center gap-1.5">
      <input
        aria-label="Заметка админа"
        value={value}
        disabled={pending}
        placeholder="—"
        onChange={(e) => {
          setValue(e.target.value)
          setState('idle')
        }}
        onBlur={() => {
          if (dirty) save()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className={cn(
          'w-40 rounded-btn border bg-surface2 px-2 py-1 text-xs',
          state === 'err' ? 'border-red-500' : dirty ? 'border-accent/60' : 'border-border',
        )}
      />
      {pending && <span className="text-[10px] text-muted">…</span>}
      {state === 'ok' && !dirty && !pending && <span className="text-[10px] text-accent-text">✓</span>}
    </div>
  )
}
