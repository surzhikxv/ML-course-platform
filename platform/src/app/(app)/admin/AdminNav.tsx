'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'

const links = [
  { href: '/admin', label: 'Обзор', exact: true },
  { href: '/admin/students', label: 'Ученики' },
  { href: '/admin/content', label: 'Контент' },
  { href: '/admin/applications', label: 'Заявки' },
  { href: '/admin/sales', label: 'Продажи' },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Разделы админки" className="flex flex-wrap gap-1.5 border-b border-border pb-4">
      {links.map((l) => {
        const active = l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(l.href + '/')
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-btn px-3 py-1.5 text-sm transition-colors',
              active ? 'bg-accent/12 text-accent-text' : 'text-muted hover:bg-surface2 hover:text-text',
            )}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
