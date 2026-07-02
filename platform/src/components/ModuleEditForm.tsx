'use client'
import { useState, useTransition } from 'react'
import { updateModuleAction } from '@/app/actions/admin'

export function ModuleEditForm({
  slug,
  initial,
}: {
  slug: string
  initial: { title: string; goal: string; artifact: string; intro: string | null; aiNote: string | null }
}) {
  const [form, setForm] = useState({
    title: initial.title,
    goal: initial.goal,
    artifact: initial.artifact,
    intro: initial.intro ?? '',
    aiNote: initial.aiNote ?? '',
  })
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)
  const save = () =>
    start(async () => {
      try {
        await updateModuleAction({ slug, ...form })
        setMsg('Сохранено')
      } catch (e) {
        setMsg('Ошибка: ' + (e as Error).message)
      }
    })
  return (
    <div className="flex flex-col gap-4 text-sm">
      <Labeled label="Название">
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-btn border border-border bg-surface2 px-3 py-2" />
      </Labeled>
      <Labeled label="Цель">
        <textarea value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} rows={2} className="w-full rounded-btn border border-border bg-surface2 px-3 py-2" />
      </Labeled>
      <Labeled label="Артефакт">
        <input value={form.artifact} onChange={(e) => setForm({ ...form, artifact: e.target.value })} className="w-full rounded-btn border border-border bg-surface2 px-3 py-2" />
      </Labeled>
      <Labeled label="Вступление">
        <textarea value={form.intro} onChange={(e) => setForm({ ...form, intro: e.target.value })} rows={2} className="w-full rounded-btn border border-border bg-surface2 px-3 py-2" />
      </Labeled>
      <Labeled label="AI-ассистент">
        <textarea value={form.aiNote} onChange={(e) => setForm({ ...form, aiNote: e.target.value })} rows={2} className="w-full rounded-btn border border-border bg-surface2 px-3 py-2" />
      </Labeled>
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={pending} className="rounded-btn bg-accent px-5 py-2.5 text-on-accent shadow-glow disabled:opacity-60">
          {pending ? 'Сохранение…' : 'Сохранить модуль'}
        </button>
        {msg && <span className="text-accent-text">{msg}</span>}
      </div>
    </div>
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-muted">{label}</span>
      {children}
    </label>
  )
}
