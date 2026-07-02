# ML-инженер с нуля — лендинг

Анимированный одностраничный лендинг-кейс курса «ML-инженер с нуля».
Standalone SPA: **Vite + React + TypeScript**, **Tailwind CSS**, **Framer Motion**
(`motion/react`) для анимаций, **Lenis** для плавного инерционного скролла.

Эстетика — «кодерская»: JetBrains Mono на всём, тёплый почти-чёрный фон,
терракотовый акцент, светлая/тёмная тема. Контент берётся из `../course.md`
(единственный источник правды) и перенесён дословно в `src/lib/content.ts`.

## Быстрый старт

```bash
npm install      # установить зависимости
npm run dev      # локальная разработка → http://localhost:5173
npm run build    # прод-сборка в ./dist (сначала typecheck, затем vite build)
npm run preview  # локально посмотреть готовую сборку из ./dist
npm run typecheck
```

Требуется Node.js 18.18+ / 20+ / 22+ (проверено на Node 24).

## Структура

```
index.html                 SEO/OG-мета, self-hosted JetBrains Mono, анти-FOUC тема
tailwind.config.ts         дизайн-токены (единый источник, CSS-переменные)
src/
  index.css                токены обеих тем, базовые стили, prefers-reduced-motion
  theme/tokens.ts          JS-зеркало токенов (theme-color, easing/тайминги)
  lib/
    content.ts             ВЕСЬ контент лендинга (дословно из course.md)
    motion.ts              общие Framer-варианты (fadeUp, stagger, wordReveal)
    useLenis.ts            инициализация Lenis + scrollToId (плавные якоря)
    useScrollSpy.ts        активная секция для навбара
    usePrefersReducedMotion.ts
    cn.ts
  components/
    ThemeProvider · ThemeToggle       тёмная/светлая тема (localStorage)
    Navbar · NavUnderline             sticky-навбар, scroll-spy, волнистое подчёркивание (layoutId)
    Reveal · WavyUnderline · Parallax анимационные примитивы
    WindowFrame · mockups             IDE/терминал/GitHub-карточка (чистый CSS, тема-aware)
    Section · ui                      секция-обёртка, eyebrow, CTA, заголовки
    sections/                         Hero · Outcomes · Curriculum · Honest · Faq · FinalCta · Footer
  App.tsx · main.tsx
```

## Дизайн-токены

Все цвета — CSS-переменные в `src/index.css` (space-separated RGB-каналы, чтобы
работали утилиты прозрачности) и обёрнуты в `tailwind.config.ts`. Правишь цвет —
правишь одну переменную, обе темы подхватывают.

## Анимации

- Плавный инерционный скролл (Lenis), выключается при `prefers-reduced-motion`.
- Scroll-reveal через Framer `whileInView` + `staggerChildren`; появление
  `opacity 0→1`, `translateY 28→0`, триггер один раз.
- Hero-заголовок — пословный masked-reveal; ключевое слово подчёркнуто рисованным
  SVG-путём (draw-in по `pathLength`).
- Навбар: активный пункт подсвечен волнистой линией, которая «переезжает» между
  пунктами (`layoutId`).
- Карточки — hover-lift + терракотовое свечение; мокапы — лёгкий параллакс.
- Анимируются только `transform`/`opacity` (60fps). Крупные движения глушатся при
  `prefers-reduced-motion` (глобально через `MotionConfig reducedMotion="user"`
  плюс `@media` в CSS).

## Ссылка на полную программу

Вторичная CTA «Полный план курса ↗» ведёт на константу `PROGRAM_URL`
(`src/lib/content.ts`), по умолчанию `/course/`. Это детальный сайт-программа
на Astro + Starlight (в корне репозитория, генерируется из `course.md`).

Варианты деплоя:

- **Раздельно.** Задеплой лендинг и программу на два адреса, а `PROGRAM_URL`
  замени на абсолютный URL программы (`https://…`) — тогда ссылка откроется в
  новой вкладке автоматически.
- **Вместе (один домен).** Лендинг на `/`, программа на `/course`. Собери оба
  проекта и положи сборку Starlight в `dist/course`, либо настрой на хостинге
  rewrite. Пример для Vercel-монорепо: корневой `vercel.json` с двумя сборками и
  rewrite `"/course/(.*)" → сборка Starlight`. `PROGRAM_URL` при этом остаётся
  `/course/`.

## Деплой на Vercel

В папке есть `vercel.json` (`buildCommand: npm run build`, `outputDirectory: dist`,
SPA-rewrite). Через веб-интерфейс: **Add New → Project**, выбери репозиторий,
укажи **Root Directory** = `webapp` — Vercel определит Vite автоматически.

CLI:

```bash
npm i -g vercel
cd webapp && vercel --prod
```

## Доступность и производительность

Семантическая разметка, skip-link, `focus-visible`, `aria-expanded` у аккордеона,
`role="switch"`/`aria-checked` у тумблера темы, контраст AA в обеих темах,
`prefers-reduced-motion`. Шрифт самохостится (без внешних запросов), анимации —
только `transform`/`opacity`. Внешние ссылки — `target="_blank" rel="noopener noreferrer"`.
