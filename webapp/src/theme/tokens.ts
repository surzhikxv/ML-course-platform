/**
 * JS-зеркало ключевых токенов. CSS-переменные в index.css — основной источник
 * для стилей; здесь лежат значения, нужные из JS (например, <meta theme-color>
 * при переключении темы, и общий easing/тайминги анимаций).
 */
export type ThemeName = 'dark' | 'light'

export const THEME_COLOR: Record<ThemeName, string> = {
  dark: '#171314',
  light: '#F3EEE6',
}

/** Общий «мягкий» easing для входных анимаций (cubic-bezier ~ easeOut). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const

export const DUR = {
  fast: 0.4,
  base: 0.6,
  slow: 0.9,
} as const

/** Смещение по Y для scroll-reveal (px). */
export const REVEAL_Y = 28
