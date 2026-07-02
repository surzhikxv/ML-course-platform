'use client'
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { NAV_LINKS } from './content'
import { useScrollSpy } from '@/lib/hooks/useScrollSpy'
import { scrollToId } from '@/lib/hooks/useLenis'
import { cn } from '@/lib/cn'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NavUnderline } from '@/components/NavUnderline'

const IDS = NAV_LINKS.map((l) => l.id)

function NavItem({
  id,
  label,
  active,
  onClick,
}: {
  id: string
  label: string
  active: boolean
  onClick: (id: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'relative px-1 py-1 text-sm transition-colors',
        active ? 'text-text' : 'text-muted hover:text-text',
      )}
    >
      {label}
      {active && <NavUnderline />}
    </button>
  )
}

export function Navbar() {
  const active = useScrollSpy(IDS)
  const [open, setOpen] = useState(false)

  const go = (id: string) => {
    setOpen(false)
    scrollToId(id)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="border-b border-border/70 bg-bg/72 backdrop-blur-md">
        <nav aria-label="Основная навигация" className="content-wrap flex h-16 items-center justify-between gap-4">
          {/* Слева — тумблер темы (как у референса) */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/" className="hidden select-none text-sm text-muted sm:inline">
              <span className="text-accent-text">ml</span>-курс
            </Link>
          </div>

          {/* По центру — якорные ссылки со scroll-spy (десктоп) */}
          <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 md:flex">
            {NAV_LINKS.map((l) => (
              <NavItem key={l.id} id={l.id} label={l.label} active={active === l.id} onClick={go} />
            ))}
          </div>

          {/* Справа — вход + CTA + кнопка мобильного меню */}
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm text-muted transition-colors hover:text-text sm:inline">
              Войти
            </Link>
            <Link
              href="/register"
              className="hidden rounded-btn bg-accent px-4 py-2 text-sm font-medium text-on-accent shadow-glow transition-all hover:-translate-y-0.5 hover:bg-accent-hover sm:inline-flex"
            >
              Начать
            </Link>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-border text-text md:hidden"
              aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <Burger open={open} />
            </button>
          </div>
        </nav>
      </div>

      {/* Мобильное меню */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b border-border bg-bg/95 backdrop-blur-md md:hidden"
          >
            <ul className="content-wrap flex flex-col gap-1 py-3">
              {NAV_LINKS.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => go(l.id)}
                    aria-current={active === l.id ? 'true' : undefined}
                    className={cn(
                      'w-full rounded-btn px-3 py-2.5 text-left text-sm transition-colors',
                      active === l.id ? 'bg-surface text-accent-text' : 'text-muted hover:bg-surface',
                    )}
                  >
                    {l.label}
                  </button>
                </li>
              ))}
              <li className="mt-1 flex gap-2 pt-1">
                <Link
                  href="/login"
                  className="flex-1 rounded-btn border border-border px-3 py-2.5 text-center text-sm text-text"
                >
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="flex-1 rounded-btn bg-accent px-3 py-2.5 text-center text-sm font-medium text-on-accent shadow-glow"
                >
                  Начать
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

function Burger({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
      <motion.path d="M3 6h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" animate={open ? { d: 'M4 4l12 12' } : { d: 'M3 6h14' }} />
      <motion.path d="M3 10h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" animate={open ? { opacity: 0 } : { opacity: 1 }} />
      <motion.path d="M3 14h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" animate={open ? { d: 'M4 16l12-12' } : { d: 'M3 14h14' }} />
    </svg>
  )
}
