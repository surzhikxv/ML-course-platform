# ML-инженер с нуля — сайт-курс

Сайт курса «ML-инженер с нуля: маршрут на 72 недели», собранный на
[Astro](https://astro.build/) + [Starlight](https://starlight.astro.build/).

**`course.md` в корне — единственный источник правды.** Весь текст, ссылки и
структура сайта берутся только из него. Страницы (главная, правила, работа с
AI-ассистентом, 12 модулей, приложение) и сайдбар **генерируются** из `course.md`
скриптом `scripts/generate.mjs`. Чтобы изменить контент — правьте `course.md` и
пересоберите: ничего в `src/content/docs/**` руками трогать не нужно (эта папка
в `.gitignore`, она производная).

## Что внутри

- **Прогресс-трекинг.** Каждый недельный чекпоинт из `course.md` (`- [ ]`) —
  интерактивный чекбокс. Состояние хранится в `localStorage` по уникальному id
  недели и не теряется между визитами. Вверху каждого модуля и на главной —
  индикатор прогресса (сколько чекпоинтов отмечено).
- **Из коробки Starlight:** сайдбар, полнотекстовый поиск, тёмная/светлая тема,
  адаптив, моноширинный стиль для команд.
- **Внешние ссылки** открываются в новой вкладке (`target="_blank"`).

## Требования

- [Node.js](https://nodejs.org/) 18.20.8+ / 20.3.0+ / 22+ (проверено на Node 24).

## Быстрый старт

```bash
npm install      # установить зависимости (заодно сгенерирует контент из course.md)
npm run dev      # локальная разработка → http://localhost:4321
npm run build    # прод-сборка в ./dist (перед сборкой контент регенерируется)
npm run preview  # локально посмотреть готовую сборку из ./dist
```

Отдельно перегенерировать страницы из `course.md` можно командой `npm run generate`
(запускается автоматически перед `dev` и `build`, а также после `npm install`).

## Как это устроено

```
course.md                  # ← источник правды (правьте только его)
scripts/generate.mjs       # парсит course.md → страницы + данные сайдбара
astro.config.mjs           # Starlight, внешние ссылки, подключение прогресс-скрипта
src/
  components/
    Checkpoint.astro       # интерактивный чекбокс чекпоинта
    Progress.astro         # индикатор прогресса по диапазону недель
  styles/custom.css        # стили прогресса и чекпоинтов (через тему Starlight)
  content.config.ts        # коллекция контента Starlight
  content/docs/**          # ГЕНЕРИРУЕТСЯ из course.md (в .gitignore)
  generated/sidebar.js     # ГЕНЕРИРУЕТСЯ из course.md (в .gitignore)
public/progress.js         # клиентский рантайм: localStorage + пересчёт прогресса
```

Разбивка `course.md` → страницы:

| Раздел `course.md`               | Страница               |
| -------------------------------- | ---------------------- |
| H1 + вводный блок + «Карта курса» | `/` (главная)          |
| «Правила курса»                  | `/rules/`              |
| «Как работать с AI-ассистентом»  | `/ai-assistant/`       |
| «Модуль 0…11»                    | `/modules/module-0…11/`|
| «Приложение»                     | `/appendix/`           |

Генератор проверяет инварианты (ровно 12 модулей, 72 недели, 72 чекпоинта) и
падает с понятной ошибкой, если структура `course.md` разъедется.

## Деплой

### Vercel (рекомендуется — проще всего)

Astro-сайт Vercel собирает без настройки. В репозитории уже есть `vercel.json`,
который фиксирует `buildCommand` (`npm run build`, чтобы отработала генерация) и
`outputDirectory` (`dist`).

- **Через веб-интерфейс:** запушьте репозиторий на GitHub/GitLab, в Vercel
  нажмите **Add New → Project**, выберите репозиторий — и **Deploy**. Всё
  определится автоматически.
- **Через CLI:**
  ```bash
  npm i -g vercel
  vercel          # превью-деплой
  vercel --prod   # прод-деплой
  ```

Для корректного sitemap и канонических ссылок задайте в настройках проекта
переменную окружения `SITE_URL` (например, `https://ваш-домен.vercel.app`).

### GitHub Pages (альтернатива)

Сайт лежит в подпапке `/<repo>/`, поэтому нужны две переменные окружения при
сборке — `SITE_URL` и `BASE_PATH` (из `BASE_PATH` собирается и путь к
`progress.js`, менять код не требуется). Создайте `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: withastro/action@v3
        env:
          SITE_URL: https://<user>.github.io
          BASE_PATH: /<repo>/
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Замените `<user>` и `<repo>`, включите Pages (**Settings → Pages → Source:
GitHub Actions**) и запушьте в `main`.

## Обновление курса

Правьте `course.md` — и пересоберите (`npm run build`) или перезапустите
`npm run dev`. Структуру держите как в исходнике: `## Модуль N · …` для модулей,
`### Неделя N · …` для недель, `- [ ] **Чекпоинт:** …` для чекпоинтов.
