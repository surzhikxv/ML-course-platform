'use client'
import { useState, useTransition } from 'react'
import { updateTopicAction } from '@/app/actions/admin'

type Resource = { label: string; url: string }

export function TopicEditForm({
  slug,
  initial,
}: {
  slug: string
  initial: { title: string; theme: string; practice: string; checkpointText: string; resources: Resource[] }
}) {
  const [form, setForm] = useState({
    title: initial.title,
    theme: initial.theme,
    practice: initial.practice,
    checkpointText: initial.checkpointText,
  })
  const [resources, setResources] = useState<Resource[]>(initial.resources)
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  const save = () =>
    start(async () => {
      setMsg(null)
      try {
        await updateTopicAction({ slug, ...form, resources: resources.filter((r) => r.label && r.url) })
        setMsg('Сохранено')
      } catch (e) {
        setMsg('Ошибка: ' + (e as Error).message)
      }
    })

  return (
    <div className="flex flex-col gap-5">
      <TextField label="Заголовок недели" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
      <TextArea label="Тема" value={form.theme} onChange={(v) => setForm({ ...form, theme: v })} />
      <TextArea label="Практика" value={form.practice} onChange={(v) => setForm({ ...form, practice: v })} />
      <TextArea label="Чекпоинт" value={form.checkpointText} onChange={(v) => setForm({ ...form, checkpointText: v })} />
      <fieldset className="rounded-card border border-border p-4">
        <legend className="px-2 text-sm text-muted">Ресурсы</legend>
        <div className="flex flex-col gap-2">
          {resources.map((r, i) => (
            <div key={i} className="flex flex-wrap gap-2">
              <input
                value={r.label}
                placeholder="Название"
                onChange={(e) => setResources(resources.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                className="min-w-[140px] flex-1 rounded-btn border border-border bg-surface2 px-3 py-2 text-sm"
              />
              <input
                value={r.url}
                placeholder="https://…"
                onChange={(e) => setResources(resources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                className="min-w-[200px] flex-[2] rounded-btn border border-border bg-surface2 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setResources(resources.filter((_, j) => j !== i))}
                className="rounded-btn border border-border px-3 text-sm text-muted"
                aria-label="Удалить ресурс"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setResources([...resources, { label: '', url: '' }])}
            className="self-start rounded-btn border border-border px-3 py-1.5 text-xs text-muted hover:text-text"
          >
            + ресурс
          </button>
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-btn bg-accent px-5 py-2.5 text-sm text-on-accent shadow-glow disabled:opacity-60"
        >
          {pending ? 'Сохранение…' : 'Сохранить'}
        </button>
        {msg && <span className="text-sm text-accent-text">{msg}</span>}
      </div>
    </div>
  )
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="rounded-btn border border-border bg-surface2 px-3.5 py-2.5" />
    </label>
  )
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className="rounded-btn border border-border bg-surface2 px-3.5 py-2.5" />
    </label>
  )
}
