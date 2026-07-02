'use client'
import { useOptimistic, useTransition } from 'react'
import { toggleCheckpointAction } from '@/app/actions/checkpoint'
import { cn } from '@/lib/cn'

export function CheckpointButton({ topicId, initialDone }: { topicId: string; initialDone: boolean }) {
  const [done, setDone] = useOptimistic(initialDone)
  const [pending, startTransition] = useTransition()

  const onClick = () => {
    const next = !done
    startTransition(async () => {
      setDone(next)
      await toggleCheckpointAction({ topicId, completed: next })
    })
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={done}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-btn px-5 py-3 text-sm font-medium transition-all disabled:opacity-70',
        done
          ? 'border border-accent/45 bg-accent/12 text-accent-text'
          : 'bg-accent text-on-accent shadow-glow hover:-translate-y-0.5 hover:bg-accent-hover',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid h-5 w-5 place-items-center rounded-full border',
          done ? 'border-accent bg-accent text-on-accent' : 'border-on-accent/60',
        )}
      >
        {done ? '✓' : ''}
      </span>
      {done ? 'Пройдено — снять отметку' : 'Отметить пройденным'}
    </button>
  )
}
