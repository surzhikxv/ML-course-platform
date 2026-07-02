# Дизайн-спек: анимированный лендинг-кейс «ML-инженер с нуля»

Дата: 2026-07-02

## Цель

Одностраничный анимированный лендинг-кейс для курса «ML-инженер с нуля»
продакшн-качества, визуально в стиле референса `vibe.sukharev.dev`: тёплый
почти-чёрный фон, терракотовый акцент, JetBrains Mono на всём, «вау»-анимации
со вкусом. Источник контента — `course.md` (единственный источник правды);
ключевые формулировки вшиты в код `webapp/src/lib/content.ts` дословно.

## Размещение

Отдельное самостоятельное SPA в подпапке **`webapp/`** (Vite + React + TS),
как surface `webapp` в шаблоне Vibe Coding Template. Существующий сайт-программа
на Astro + Starlight (генерируется из `course.md`) **не трогаем** — его Vercel-деплой
остаётся рабочим. Лендинг собирается и деплоится независимо (`vite build → webapp/dist`).

Вторичная CTA «Полный план курса ↗» ведёт на константу `PROGRAM_URL`
(по умолчанию `/course/`, задокументировано). В README — рецепт унифицированного
деплоя (лендинг на `/`, Starlight на `/course`), но лендинг работает и standalone.

## Стек

- Vite + React 18 + TypeScript, статическая сборка.
- Tailwind CSS (дизайн-токены через CSS-переменные).
- Framer Motion (`motion/react`) — анимации.
- Lenis — плавный инерционный скролл.
- `@fontsource/jetbrains-mono` (variable) — самохостинг шрифта.

## Дизайн-токены (CSS-переменные, тема через `data-theme`)

Тёмная (по умолчанию): фон `#171314`, поверхность `#201B1A`, бордер `#332B29`,
текст `#F5F4EF`, приглушённый `#A69E97`, акцент `#C55A33`, акцент-hover `#E07A4D`.
Светлая: калибрированный тёплый инверс с сохранением того же терракотового акцента,
контраст AA. Радиусы: карточки 16–20px, кнопки 12px. Мягкие тени + терракотовое
свечение у первичной CTA. Контентная ширина ~1080px.

## Структура файлов

```
webapp/
  index.html            SEO title/desc/OG, self-hosted шрифт
  tailwind.config.ts    токены (единый источник, CSS-переменные)
  src/
    theme/tokens.ts     токены для JS; light+dark
    lib/content.ts      весь контент курса, дословно из course.md
    lib/useLenis.ts · usePrefersReducedMotion.ts · useScrollSpy.ts · motion.ts
    components/
      ThemeProvider · ThemeToggle · Navbar (scroll-spy + wavy underline layoutId)
      Reveal (whileInView fadeUp+stagger) · WavyUnderline (SVG draw-in)
      WindowFrame · IdeMock/TerminalMock/GithubCardMock (CSS, тема-aware)
      Section
      sections/{Hero,Outcomes,Curriculum,Honest,Faq,FinalCta,Footer}
    App.tsx · main.tsx · index.css
  README.md             install / dev / build
```

## Секции (ритм референса)

1. Sticky-навбар: тумблер темы слева · якоря Привет/Программа/Честно/Вопросы ·
   CTA «Начать» справа. Активный пункт — переезжающее волнистое подчёркивание.
2. HERO: eyebrow «ML-ИНЖЕНЕРИЯ · 72 НЕДЕЛИ · С НУЛЯ ДО НАЙМА»; заголовок
   «ML-инженер с нуля» (пословный masked-reveal, «с нуля» — акцент + волнистое
   подчёркивание draw-in); подзаголовок из course.md; две CTA. IDE-мокап с параллаксом.
3. ЧТО БУДЕТ НА ВЫХОДЕ: 5 карточек-исходов, стаггер-ревил.
4. ПРОГРАММА (#blocks): «Карта курса», 12 карточек модулей (номер, название,
   недели, цель, артефакт). Флагманы (8, 9) выделены. Hover-lift, стаггер.
5. ЧЕСТНО (#honest): выделенный акцентный блок «Честная рамка».
6. ВОПРОСЫ (#faq): аккордеон (Framer height), aria-expanded.
7. ФИНАЛЬНАЯ CTA (#action): «Начать сейчас» + примечание про бесплатное ядро.
8. Футер: ссылки, «Курс — маршрут, а не клетка».

## Анимации

Только `transform`/`opacity`. `Reveal` variants: opacity 0→1, y 28→0, easeOut,
`viewport once`, margin −15%, `staggerChildren` 0.08. Hero — masked per-word.
`WavyUnderline` — анимация `pathLength` на inView. Навбар — активная волнистая
линия через `layoutId`. Карточки — hover translateY −4px + свечение. Мокапы —
параллакс `useScroll`+`useTransform`. Всё под `prefers-reduced-motion` (крупные
движения отключаются, остаётся мгновенное появление).

## Доступность и производительность

Семантика (landmarks, skip-link), `focus-visible`, `aria-expanded` у аккордеона,
role="switch"/`aria-checked` у тумблера, контраст AA в обеих темах,
`prefers-reduced-motion`. Lighthouse ≥90: transform/opacity, самохостинг шрифта,
lazy для тяжёлого. SEO: title/description/OG, внешние ссылки `target=_blank rel=noopener`.

## Границы

Не трогаем `course.md`, `astro.config.mjs`, `scripts/`, существующий `src/`.
Вся работа изолирована в `webapp/`.
