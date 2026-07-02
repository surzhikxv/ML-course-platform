import { motion } from 'motion/react'
import { useTheme } from './ThemeProvider'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.7" />
      <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6" />
      </g>
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true">
      <path
        d="M20 14.2A8 8 0 1 1 9.8 4a6.4 6.4 0 0 0 10.2 10.2z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const reduced = usePrefersReducedMotion()
  const isLight = theme === 'light'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? 'Включить тёмную тему' : 'Включить светлую тему'}
      onClick={toggle}
      className="group relative inline-flex h-8 w-[58px] items-center rounded-full border border-border bg-surface2 px-1 transition-colors hover:border-accent/50"
    >
      {/* Иконки-подложки по краям */}
      <span className="pointer-events-none absolute left-[9px] text-muted transition-colors group-aria-[checked=true]:text-accent">
        <SunIcon />
      </span>
      <span className="pointer-events-none absolute right-[9px] text-accent transition-colors group-aria-[checked=true]:text-muted">
        <MoonIcon />
      </span>
      {/* Ползунок */}
      <motion.span
        className="relative z-10 h-6 w-6 rounded-full bg-accent shadow-glow"
        animate={{ x: isLight ? 0 : 26 }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 520, damping: 34 }
        }
      />
    </button>
  )
}
