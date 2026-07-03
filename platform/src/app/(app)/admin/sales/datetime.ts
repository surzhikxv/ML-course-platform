/** ISO-строка → значение для <input type="datetime-local"> в локальной tz браузера. */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Значение datetime-local (локальная tz браузера) → ISO-строка (UTC) или null. */
export function localInputToIso(local: string): string | null {
  if (!local) return null
  const d = new Date(local)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** Общий класс инпутов админ-форм продаж. */
export const inputCls = 'rounded-btn border border-border bg-surface2 px-3 py-2 text-sm'
