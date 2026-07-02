'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { ThemeToggle } from './ThemeToggle'
import { logoutAction } from '@/app/actions/session'

const links = [
  { href: '/dashboard', label: 'Дашборд' },
  { href: '/modules', label: 'Карта курса' },
  { href: '/profile', label: 'Профиль' },
]

export function AppNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()
  const all = isAdmin ? [...links, { href: '/admin', label: 'Админка' }] : links
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/70 bg-bg/72 backdrop-blur-md">
      <nav aria-label="Навигация кабинета" className="content-wrap flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/dashboard" className="hidden select-none text-sm text-muted sm:inline">
            <span className="text-accent-text">ml</span>-курс
          </Link>
        </div>
        <div className="flex items-center gap-4 md:gap-6">
          {all.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + '/')
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn('text-sm transition-colors', active ? 'text-accent-text' : 'text-muted hover:text-text')}
              >
                {l.label}
              </Link>
            )
          })}
          <form action={logoutAction}>
            <button type="submit" className="text-sm text-muted transition-colors hover:text-text">
              Выйти
            </button>
          </form>
        </div>
      </nav>
    </header>
  )
}
