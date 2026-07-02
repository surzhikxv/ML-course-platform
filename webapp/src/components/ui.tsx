import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { scrollToId } from '../lib/useLenis'
import { Reveal } from './Reveal'

/** UPPERCASE-надпись-eyebrow с терракотовой засечкой слева. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-eyebrow text-muted',
        className,
      )}
    >
      <span aria-hidden className="h-px w-6 bg-accent" />
      {children}
    </span>
  )
}

/** Заголовок секции: eyebrow + крупный mono-заголовок + подзаголовок. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  titleId,
  className,
}: {
  eyebrow: string
  title: ReactNode
  subtitle?: ReactNode
  titleId?: string
  className?: string
}) {
  return (
    <Reveal className={cn('max-w-2xl', className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={titleId}
        className="mt-4 text-[clamp(1.8rem,4.4vw,2.9rem)] font-semibold leading-[1.08] tracking-tight"
      >
        {title}
      </h2>
      {subtitle && <p className="mt-4 text-[15px] leading-relaxed text-muted">{subtitle}</p>}
    </Reveal>
  )
}

type CtaProps = {
  children: ReactNode
  variant?: 'primary' | 'secondary'
  className?: string
}

const base =
  'group inline-flex items-center justify-center gap-2 rounded-btn px-5 py-3 text-sm font-medium transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'

const styles = {
  primary:
    'bg-accent text-on-accent shadow-glow hover:bg-accent-hover hover:-translate-y-0.5 hover:shadow-glow-strong active:translate-y-0',
  secondary:
    'border border-border bg-surface text-text hover:-translate-y-0.5 hover:border-accent/60 hover:text-accent-text',
} as const

/** Кнопка-CTA, скроллящая к секции по id (плавно, через Lenis). */
export function CtaScroll({
  target,
  children,
  variant = 'primary',
  className,
}: CtaProps & { target: string }) {
  return (
    <button
      type="button"
      onClick={() => scrollToId(target)}
      className={cn(base, styles[variant], className)}
    >
      {children}
    </button>
  )
}

/** Кнопка-CTA-ссылка (внешняя или на сайт-программу). */
export function CtaLink({
  href,
  external = false,
  children,
  variant = 'secondary',
  className,
}: CtaProps & { href: string; external?: boolean }) {
  const ext = external ? { target: '_blank', rel: 'noopener noreferrer' } : {}
  return (
    <a href={href} {...ext} className={cn(base, styles[variant], className)}>
      {children}
    </a>
  )
}
