/** Неразрывный пробел (U+00A0). */
const NBSP = ' '

/**
 * Форматирование рублей по контракту: «45 000 ₽».
 * Разделитель тысяч и пробел перед ₽ — неразрывные (U+00A0), детерминированно
 * (не зависит от ICU-локали рантайма).
 */
export function formatRub(rub: number): string {
  const n = Math.round(rub)
  const sign = n < 0 ? '-' : ''
  const grouped = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  return `${sign}${grouped}${NBSP}₽`
}

/**
 * «31.07.2026 23:59» в МСК (UTC+3), детерминированно и без зависимости от tz
 * рантайма — для админки/CSV, где аудитория работает по московскому времени.
 */
export function formatDateTimeMsk(d: Date): string {
  const t = new Date(d.getTime() + 3 * 3_600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(t.getUTCDate())}.${p(t.getUTCMonth() + 1)}.${t.getUTCFullYear()} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`
}
