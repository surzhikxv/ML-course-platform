// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import rehypeExternalLinks from 'rehype-external-links';
import { unified } from '@astrojs/markdown-remark';
import { sidebar } from './src/generated/sidebar.js';

// Базовый путь. Для Vercel — «/» (по умолчанию). Для GitHub Pages задать
// BASE_PATH=/<repo>/ (см. README). Из него же строится ссылка на progress.js.
const BASE = process.env.BASE_PATH ?? '/';
const progressScript = `${BASE.replace(/\/+$/, '')}/progress.js`;

// https://astro.build/config
export default defineConfig({
  // Продакшн-URL для sitemap и канонических ссылок. Задаётся через переменную
  // окружения SITE_URL (см. README, раздел «Деплой»); без неё sitemap пропускается.
  site: process.env.SITE_URL,
  base: BASE,
  // Все внешние ссылки открываются в новой вкладке (применяется ко всему контенту).
  // Astro 7 API: собственный unified-процессор; Starlight дописывает в него свои
  // плагины. gfm/smartypants заданы явно, чтобы сохранить таблицы и типографику.
  markdown: {
    processor: unified({
      gfm: true,
      smartypants: true,
      rehypePlugins: [
        [rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] }],
      ],
    }),
  },
  integrations: [
    starlight({
      title: 'ML-инженер с нуля',
      locales: {
        root: { label: 'Русский', lang: 'ru' },
      },
      customCss: ['./src/styles/custom.css'],
      // Клиентский рантайм прогресс-трекинга (public/progress.js).
      head: [
        { tag: 'script', attrs: { src: progressScript, defer: true } },
      ],
      sidebar,
    }),
  ],
});
