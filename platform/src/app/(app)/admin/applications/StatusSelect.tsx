'use client'
import { useState, useTransition } from 'react'
import type { ApplicationStatus } from '@prisma/client'
import { setApplicationStatusAction } from '@/app/actions/admin'
import { STATUS_VALUES, STATUS_LABELS } from '@/lib/applications'
import { cn } from '@/lib/cn'

export function StatusSelect({ id, status }: { id: string; status: ApplicationStatus }) {
  const [value, setValue] = useState<ApplicationStatus>(status)
  const [err, setErr] = useState(false)
  const [pending, start] = useTransition()

  return (
    <select
      aria-label="Статус заявки"
      value={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as ApplicationStatus
        const prev = value
        setValue(next)
        setErr(false)
        start(async () => {
          try {
            await setApplicationStatusAction({ id, status: next })
          } catch {
            setValue(prev)
            setErr(true)
          }
        })
      }}
      className={cn(
        'rounded-btn border bg-surface2 px-2 py-1 text-xs disabled:opacity-60',
        err ? 'border-red-500' : 'border-border',
      )}
    >
      {STATUS_VALUES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  )
}
