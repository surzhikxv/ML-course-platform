import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="content-wrap flex min-h-dvh flex-col items-center justify-center gap-4 text-center">
      <p className="text-[11px] uppercase tracking-eyebrow text-muted">404</p>
      <h1 className="text-3xl font-semibold">Страница не найдена</h1>
      <Link href="/" className="text-accent-text hover:underline">
        ← На главную
      </Link>
    </main>
  )
}
