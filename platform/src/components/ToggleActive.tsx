'use client'
import { useTransition } from 'react'
import { setStudentActiveAction } from '@/app/actions/admin'
import { cn } from '@/lib/cn'

export function ToggleActive({ userId, isActive }: { userId: string; isActive: boolean }) {
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => setStudentActiveAction({ userId, isActive: !isActive }))}
      className={cn(
        'rounded-btn px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60',
        isActive
          ? 'border border-border text-muted hover:border-accent/50 hover:text-accent-text'
          : 'bg-accent text-on-accent',
      )}
    >
      {isActive ? 'Отключить' : 'Включить'}
    </button>
  )
}
