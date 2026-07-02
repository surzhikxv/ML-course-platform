import type { Config } from 'tailwindcss'

/**
 * Единый источник дизайн-токенов лендинга. Цвета заданы как space-separated
 * RGB-каналы в CSS-переменных (см. src/index.css) и обёрнуты в
 * `rgb(var(--x) / <alpha-value>)`, чтобы работали утилиты прозрачности
 * (bg-accent/10 и т.п.) и обе темы перекрашивались из одного места.
 */
const withAlpha = (v: string) => `rgb(var(${v}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: withAlpha('--c-bg'),
        surface: withAlpha('--c-surface'),
        surface2: withAlpha('--c-surface-2'),
        border: withAlpha('--c-border'),
        text: withAlpha('--c-text'),
        muted: withAlpha('--c-muted'),
        accent: withAlpha('--c-accent'),
        'accent-hover': withAlpha('--c-accent-hover'),
        'accent-text': withAlpha('--c-accent-text'),
        'on-accent': withAlpha('--c-on-accent'),
      },
      fontFamily: {
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '18px',
        btn: '12px',
      },
      maxWidth: {
        content: '1080px',
      },
      letterSpacing: {
        eyebrow: '0.08em',
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.20), 0 8px 30px -12px rgb(0 0 0 / 0.35)',
        'card-hover':
          '0 1px 2px rgb(0 0 0 / 0.20), 0 18px 44px -14px rgb(0 0 0 / 0.45), 0 0 0 1px rgb(var(--c-accent) / 0.35), 0 0 34px -6px rgb(var(--c-accent) / 0.28)',
        glow: '0 10px 34px -10px rgb(var(--c-accent) / 0.55), 0 0 0 1px rgb(var(--c-accent) / 0.30)',
        'glow-strong':
          '0 14px 46px -12px rgb(var(--c-accent) / 0.70), 0 0 0 1px rgb(var(--c-accent) / 0.40)',
      },
      keyframes: {
        'caret-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      animation: {
        'caret-blink': 'caret-blink 1.1s step-end infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
