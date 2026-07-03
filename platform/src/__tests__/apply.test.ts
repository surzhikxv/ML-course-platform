import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { prisma } from '@/lib/db'
import { checkPromo, submitApplication } from '@/app/actions/apply'

// revalidatePath работает только в контексте запроса Next — в тестах мокаем в no-op.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

const P_OK = 'VITESTOK10'
const P_BIG = 'VITESTBIG50'
const P_EXPIRED = 'VITESTEXPIRED'
const P_EXHAUSTED = 'VITESTEXH'
const P_INACTIVE = 'VITESTINACT'
const P_LIMIT1 = 'VITESTLIMIT1'
const ALL_CODES = [P_OK, P_BIG, P_EXPIRED, P_EXHAUSTED, P_INACTIVE, P_LIMIT1]

let base = 45000
let testCampaignId = ''
let testCohortId = ''
let savedCampaignIds: string[] = []
let savedCohortIds: string[] = []
const createdAppIds: string[] = []

// Ожидаемые цены (независимая арифметика, не через computeGuidedPrice).
const priceCampaign30 = () => Math.round((base * 70) / 100)
const pricePromo50 = () => Math.round((base * 50) / 100)

beforeAll(async () => {
  base = (await prisma.tier.findUnique({ where: { id: 'guided' } }))?.priceRub ?? 45000

  // Изолируем глобальное активное состояние: гасим засеянные активные кампании/потоки.
  savedCampaignIds = (await prisma.discountCampaign.findMany({ where: { active: true }, select: { id: true } })).map((c) => c.id)
  await prisma.discountCampaign.updateMany({ where: { active: true }, data: { active: false } })
  savedCohortIds = (await prisma.cohort.findMany({ where: { active: true }, select: { id: true } })).map((c) => c.id)
  await prisma.cohort.updateMany({ where: { active: true }, data: { active: false } })

  // Контролируемая кампания 30% (в далёком будущем — заведомо активна).
  testCampaignId = (
    await prisma.discountCampaign.create({
      data: { name: 'vitest-camp', percentOff: 30, endsAt: new Date('2999-01-01T00:00:00Z'), active: true },
    })
  ).id
  // Контролируемый поток с 2 местами.
  testCohortId = (
    await prisma.cohort.create({
      data: { title: 'vitest-cohort', startsAt: new Date('2999-02-01T00:00:00Z'), seatsTotal: 2, active: true },
    })
  ).id

  await prisma.promoCode.deleteMany({ where: { code: { in: ALL_CODES } } })
  await prisma.promoCode.createMany({
    data: [
      { code: P_OK, percentOff: 10, active: true },
      { code: P_BIG, percentOff: 50, active: true },
      { code: P_EXPIRED, percentOff: 10, active: true, expiresAt: new Date('2000-01-01T00:00:00Z') },
      { code: P_EXHAUSTED, percentOff: 10, active: true, maxUses: 1, usedCount: 1 },
      { code: P_INACTIVE, percentOff: 10, active: false },
      { code: P_LIMIT1, percentOff: 10, active: true, maxUses: 1, usedCount: 0 },
    ],
  })
})

afterAll(async () => {
  await prisma.application.deleteMany({
    where: { OR: [{ id: { in: createdAppIds } }, { cohortId: testCohortId }, { campaignId: testCampaignId }] },
  })
  await prisma.promoCode.deleteMany({ where: { code: { in: ALL_CODES } } })
  await prisma.cohort.deleteMany({ where: { id: testCohortId } })
  await prisma.discountCampaign.deleteMany({ where: { id: testCampaignId } })
  // Восстанавливаем засеянное активное состояние.
  if (savedCampaignIds.length)
    await prisma.discountCampaign.updateMany({ where: { id: { in: savedCampaignIds } }, data: { active: true } })
  if (savedCohortIds.length)
    await prisma.cohort.updateMany({ where: { id: { in: savedCohortIds } }, data: { active: true } })
})

describe('checkPromo', () => {
  it('not_found for unknown code', async () => {
    expect(await checkPromo('NO-SUCH-CODE-XYZ')).toEqual({ ok: false, reason: 'not_found' })
  })
  it('inactive for disabled promo', async () => {
    expect(await checkPromo(P_INACTIVE)).toEqual({ ok: false, reason: 'inactive' })
  })
  it('expired for past expiresAt', async () => {
    expect(await checkPromo(P_EXPIRED)).toEqual({ ok: false, reason: 'expired' })
  })
  it('exhausted when usedCount >= maxUses', async () => {
    expect(await checkPromo(P_EXHAUSTED)).toEqual({ ok: false, reason: 'exhausted' })
  })
  it('ok returns promo percentOff and best-of final price (case-insensitive)', async () => {
    const r = await checkPromo('vitestok10')
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.percentOff).toBe(10)
      // кампания 30% лучше промо 10% → финальная цена по кампании
      expect(r.finalPriceRub).toBe(priceCampaign30())
    }
  })
})

describe('submitApplication', () => {
  it('honeypot: filled website → ok without writing a row', async () => {
    const name = 'HONEYPOT BOT ' + Date.now()
    const r = await submitApplication({ name, contact: 'bot@spam.local', website: 'http://spam' })
    expect(r).toEqual({ ok: true, id: '', priceRub: 0, waitlist: false })
    const found = await prisma.application.count({ where: { name } })
    expect(found).toBe(0)
  })

  it('validation error on too-short name', async () => {
    const r = await submitApplication({ name: 'A', contact: 'me@example.com' })
    expect(r.ok).toBe(false)
  })

  it('happy path: price fixed on server, promo attached + usedCount incremented in tx', async () => {
    const before = (await prisma.promoCode.findUnique({ where: { code: P_OK } }))!.usedCount
    const r = await submitApplication({ name: 'Иван Тест', contact: '@ivan', comment: 'хочу', promoCode: 'vitestok10' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    createdAppIds.push(r.id)
    expect(r.priceRub).toBe(priceCampaign30()) // best-of: кампания 30% > промо 10%
    expect(r.waitlist).toBe(false)

    const app = (await prisma.application.findUnique({ where: { id: r.id } }))!
    expect(app.priceAtSubmit).toBe(priceCampaign30())
    expect(app.status).toBe('NEW')
    expect(app.campaignId).toBe(testCampaignId)
    expect(app.cohortId).toBe(testCohortId)
    const okPromo = await prisma.promoCode.findUnique({ where: { code: P_OK } })
    expect(app.promoCodeId).toBe(okPromo!.id)
    expect(okPromo!.usedCount).toBe(before + 1) // инкремент в транзакции
  })

  it('best-of picks the promo when it beats the campaign', async () => {
    const r = await submitApplication({ name: 'Пётр Тест', contact: '@petr', promoCode: P_BIG })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    createdAppIds.push(r.id)
    expect(r.priceRub).toBe(pricePromo50()) // промо 50% > кампания 30%
  })

  it('exhausted promo is not applied on submit (limit respected)', async () => {
    // Первая заявка расходует лимит (maxUses=1).
    const r1 = await submitApplication({ name: 'Лимит Один', contact: '@l1', promoCode: P_LIMIT1 })
    expect(r1.ok).toBe(true)
    if (r1.ok) createdAppIds.push(r1.id)
    const afterFirst = (await prisma.promoCode.findUnique({ where: { code: P_LIMIT1 } }))!
    expect(afterFirst.usedCount).toBe(1)

    // Вторая — промокод исчерпан: заявка создаётся, но без промо, usedCount не растёт.
    const r2 = await submitApplication({ name: 'Лимит Два', contact: '@l2', promoCode: P_LIMIT1 })
    expect(r2.ok).toBe(true)
    if (!r2.ok) return
    createdAppIds.push(r2.id)
    const app2 = (await prisma.application.findUnique({ where: { id: r2.id } }))!
    expect(app2.promoCodeId).toBeNull()
    const afterSecond = (await prisma.promoCode.findUnique({ where: { code: P_LIMIT1 } }))!
    expect(afterSecond.usedCount).toBe(1)
  })

  it('waitlist=true when the active cohort has no seats left', async () => {
    await prisma.cohort.update({ where: { id: testCohortId }, data: { seatsTotal: 0 } })
    const r = await submitApplication({ name: 'Лист Ожидания', contact: '@wait' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    createdAppIds.push(r.id)
    expect(r.waitlist).toBe(true)
  })
})
