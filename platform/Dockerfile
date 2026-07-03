# Прод-образ ML-платформы. Базовый образ — с зеркала public.ecr.aws
# (обход rate-limit Docker Hub на выходном IP Timeweb).
FROM public.ecr.aws/docker/library/node:20-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
# openssl нужен prisma-движку
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# --- build ---
FROM base AS build
COPY package.json package-lock.json* ./
# prisma-схема нужна до npm ci: postinstall прогоняет `prisma generate`.
COPY prisma ./prisma
RUN npm ci
COPY . .
# course.md попадает в build-контекст только на VPS: rsync кладёт ../course.md
# в корень контекста (/opt/mlplatform). Для чистого `docker build` из platform/
# файла нет — создаём заглушку, чтобы слой `COPY /app/course.md` в runner не падал.
# На VPS файл уже присутствует, поэтому команда — no-op (условие ложно).
RUN test -f course.md || printf '# course.md отсутствовал в build-контексте (заглушка сборки)\n' > course.md
RUN npm run build

# --- runner ---
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.ts ./next.config.ts
COPY --from=build /app/tsconfig.json ./tsconfig.json
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/course.md ./course.md
# scripts + src нужны для `npm run db:seed` / `db:import` внутри контейнера (tsx)
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/src ./src
EXPOSE 3000
# Миграции применяются на старте, затем — next start.
CMD ["sh", "-c", "npx prisma migrate deploy && node_modules/.bin/next start -H 0.0.0.0 -p 3000"]
