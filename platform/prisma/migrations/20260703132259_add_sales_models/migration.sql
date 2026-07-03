-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('NEW', 'CONTACTED', 'PAID', 'DECLINED');

-- CreateTable
CREATE TABLE "Tier" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "priceRub" INTEGER NOT NULL,
    "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sort" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Tier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscountCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "percentOff" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscountCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "percentOff" INTEGER NOT NULL,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cohort" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "seatsTotal" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cohort_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "comment" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'NEW',
    "promoCodeId" TEXT,
    "campaignId" TEXT,
    "cohortId" TEXT,
    "priceAtSubmit" INTEGER NOT NULL,
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiscountCampaign_active_endsAt_idx" ON "DiscountCampaign"("active", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "PromoCode_code_key" ON "PromoCode"("code");

-- CreateIndex
CREATE INDEX "Application_status_idx" ON "Application"("status");

-- CreateIndex
CREATE INDEX "Application_createdAt_idx" ON "Application"("createdAt");

-- CreateIndex
CREATE INDEX "Application_cohortId_status_idx" ON "Application"("cohortId", "status");

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_promoCodeId_fkey" FOREIGN KEY ("promoCodeId") REFERENCES "PromoCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "DiscountCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed: дефолтные данные продающего кейса (идемпотентно, фиксированные даты — без now()).
-- Timestamp-колонки без таймзоны; значения хранятся как UTC (endsAt 20:59:59Z = 23:59:59 МСК).

-- Тарифы
INSERT INTO "Tier" ("id", "title", "priceRub", "features", "sort", "active") VALUES
  ('self', 'Сам по маршруту', 0, ARRAY[
    'Полный доступ ко всем материалам курса',
    'Маршрут из 12 модулей и чекпоинтов',
    'Практические задания по каждой теме',
    'Обновления программы'
  ], 0, true)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Tier" ("id", "title", "priceRub", "features", "sort", "active") VALUES
  ('guided', 'С сопровождением', 45000, ARRAY[
    'Всё из тарифа «Сам по маршруту»',
    'Личное сопровождение наставника',
    'Разбор ваших работ и код-ревью',
    'Ответы на вопросы по программе',
    'Помощь с итоговым проектом'
  ], 1, true)
ON CONFLICT ("id") DO NOTHING;

-- Кампания скидки раннего потока (-30% до 2026-07-31 23:59:59 МСК)
INSERT INTO "DiscountCampaign" ("id", "name", "percentOff", "startsAt", "endsAt", "active") VALUES
  ('seed_campaign_early', 'Скидка раннего потока', 30, NULL, '2026-07-31 20:59:59', true)
ON CONFLICT ("id") DO NOTHING;

-- Поток набора
INSERT INTO "Cohort" ("id", "title", "startsAt", "seatsTotal", "active") VALUES
  ('seed_cohort_sep2026', 'Сентябрьский поток', '2026-09-07 00:00:00', 20, true)
ON CONFLICT ("id") DO NOTHING;

-- Промокод
INSERT INTO "PromoCode" ("id", "code", "percentOff", "maxUses", "usedCount", "active", "note") VALUES
  ('seed_promo_welcome10', 'WELCOME10', 10, 30, 0, true, 'Приветственный промокод')
ON CONFLICT ("code") DO NOTHING;
