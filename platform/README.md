# ML Course Platform («ML-инженер с нуля»)

Образовательная платформа самообучения по курсу из `../course.md`.
Next.js (App Router) + Prisma + PostgreSQL + Auth.js. Дизайн портирован из
лендинга `../webapp` (JetBrains Mono, терракота, тёмная/светлая тема, волнистые
подчёркивания, оконные мокапы, Framer Motion, Lenis) и применён на всех экранах:
публичный лендинг на `/`, кабинет ученика и админка.

## Что внутри

- Публичный лендинг (`/`) — маркетинг, тот же визуальный язык, что и кабинет.
- Аккаунты и роли `student` / `admin` (Auth.js Credentials + JWT, bcrypt).
- Импорт контента из `course.md` в БД — инвариант **12 модулей / 72 темы / 72 чекпоинта**.
- Ученик: дашборд, карта курса, страница модуля, урок с чекпоинтом, профиль.
- Серверный прогресс по чекпоинтам (оптимистичный UI на отметке).
- Админка: обзор, ученики (прогресс, вкл/выкл доступ), редактирование уроков и
  модулей в БД, кнопка переимпорта из `course.md`.

## Требования

- Node.js 20+
- PostgreSQL 16 (локально — через Docker **или** нативно; см. ниже)

## Локальный запуск

```bash
cp .env.example .env

# Вариант A — Docker (как в docker-compose.yml):
docker compose up -d                 # Postgres на :5433

# Вариант B — нативный Postgres (например, Homebrew):
#   brew install postgresql@16
#   initdb -D .pgdata -U ml --auth=trust
#   pg_ctl -D .pgdata -o "-p 5433" -l .pgdata/server.log start
#   createdb -h 127.0.0.1 -p 5433 -U ml mlcourse

npm install
npm run db:migrate                   # применить миграции
npm run db:seed                      # импорт course.md + админ + демо-ученики
npm run dev                          # http://localhost:3000
```

## Аккаунты после seed

- **Админ:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` из `.env`
  (по умолчанию `admin@mlcourse.local` / `admin12345`)
- **Ученики:** `anna@demo.local`, `boris@demo.local` (пароль `student123`)

## Команды

| Команда | Действие |
|---|---|
| `npm run dev` | дев-сервер |
| `npm run build` | прод-сборка (`prisma generate && next build`) |
| `npm run test` | Vitest: парсер-инварианты, прогресс, доступ, auth |
| `npm run db:migrate` | миграции Prisma |
| `npm run db:import` | переимпорт `course.md` в БД |
| `npm run db:seed` | импорт + админ + демо-ученики |
| `npm run db:reset` | сброс БД и повторный seed |

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `DATABASE_URL` | строка подключения к Postgres |
| `AUTH_SECRET` | секрет Auth.js (JWT) — минимум 32 символа |
| `ADMIN_EMAIL` | email первого админа (seed) |
| `ADMIN_PASSWORD` | пароль первого админа (seed) |

## Деплой (Vercel + Neon)

1. Vercel → **Root Directory = `platform`**.
2. Env: `DATABASE_URL` (Neon), `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. На релиз: `prisma migrate deploy`; один раз `npm run db:seed` для первичного
   контента и админа.

## Инварианты и переимпорт

Импорт (`db:import` / кнопка в админке) падает с понятной ошибкой, если в
`course.md` не ровно 12 модулей, 72 темы и 72 чекпоинта. После первого импорта
источник правды — БД; переимпорт из админки — явное действие, которое
перезаписывает правки контента данными из `course.md`.

## Структура

- `src/app` — маршруты (App Router): `/` лендинг, `/login` `/register`,
  `(app)/**` кабинет и админка (защищены middleware + серверными guard-ами).
- `src/components` — портированная дизайн-система + экранные компоненты.
- `src/lib` — `db`, `auth`, `course-parser`, `import`, `progress`, `validators`.
- `scripts` — `import-course.ts`, `seed.ts`.
- `prisma/schema.prisma` — модель данных.

Astro/Starlight-сайт и Vite-лендинг в корне репозитория не затрагиваются.
