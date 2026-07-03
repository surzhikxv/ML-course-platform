'use client'
import { useState, useTransition } from 'react'
import { reimportCourseAction } from '@/app/actions/admin'

/**
 * Кнопка переимпорта course.md. В отличие от старой ReimportButton показывает
 * админу и успех, и ошибку (например ENOENT, если файл не найден в контейнере).
 */
export function ReimportPanel() {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()

  const run = () =>
    start(async () => {
      setMsg(null)
      try {
        const r = await reimportCourseAction()
        setMsg({ kind: 'ok', text: `Готово: ${r.modules} модулей, ${r.topics} тем` })
        setOpen(false)
      } catch (e) {
        setMsg({ kind: 'err', text: 'Ошибка: ' + (e as Error).message })
        setOpen(false)
      }
    })

  return (
    <div className="flex flex-col items-end gap-2">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-btn border border-accent/50 bg-accent/10 px-4 py-2.5 text-sm text-accent-text hover:bg-accent/15"
        >
          Переимпорт из course.md
        </button>
      ) : (
        <div className="rounded-btn border border-accent/50 bg-surface p-3 text-sm">
          <p className="text-muted">
            Перезапишет правки контента данными из <code>course.md</code>. Продолжить?
          </p>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-btn border border-border px-3 py-1.5 text-xs text-muted"
            >
              Отмена
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={run}
              className="rounded-btn bg-accent px-3 py-1.5 text-xs text-on-accent disabled:opacity-60"
            >
              {pending ? 'Импорт…' : 'Переимпортировать'}
            </button>
          </div>
        </div>
      )}
      {msg && <p className={msg.kind === 'ok' ? 'text-xs text-accent-text' : 'text-xs text-red-500'}>{msg.text}</p>}
    </div>
  )
}
