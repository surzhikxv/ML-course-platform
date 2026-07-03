import { describe, it, expect } from 'vitest'
import { computeGuidedPrice, bestPercentOff, getOffer } from '@/lib/offer'
import { formatRub } from '@/lib/format'

describe('computeGuidedPrice / bestPercentOff (pure)', () => {
  it('base price with no discounts', () => {
    expect(computeGuidedPrice(45000, null, null)).toBe(45000)
  })

  it('campaign discount only', () => {
    expect(computeGuidedPrice(45000, { percentOff: 30 }, null)).toBe(31500)
  })

  it('promo discount only', () => {
    expect(computeGuidedPrice(45000, null, { percentOff: 10 })).toBe(40500)
  })

  it('does NOT stack — the better (larger) discount wins', () => {
    expect(bestPercentOff({ percentOff: 30 }, { percentOff: 10 })).toBe(30)
    // кампания 30% лучше промо 10% → цена по кампании
    expect(computeGuidedPrice(45000, { percentOff: 30 }, { percentOff: 10 })).toBe(31500)
    // промо 50% лучше кампании 10% → цена по промо
    expect(computeGuidedPrice(45000, { percentOff: 10 }, { percentOff: 50 })).toBe(22500)
  })

  it('rounds to whole rubles', () => {
    expect(computeGuidedPrice(45000, { percentOff: 33 }, null)).toBe(30150)
    expect(computeGuidedPrice(9999, { percentOff: 33 }, null)).toBe(Math.round((9999 * 67) / 100))
  })
})

describe('formatRub — «45 000 ₽» с неразрывными пробелами', () => {
  it('groups thousands with U+00A0 and puts U+00A0 before ₽', () => {
    expect(formatRub(45000)).toBe('45 000 ₽')
    expect(formatRub(31500)).toBe('31 500 ₽')
    expect(formatRub(0)).toBe('0 ₽')
    expect(formatRub(1234567)).toBe('1 234 567 ₽')
  })
})

describe('getOffer (integration, seeded db)', () => {
  it('reads seeded guided base + active 30% campaign → final 31500', async () => {
    const o = await getOffer()
    expect(o.guided.basePriceRub).toBe(45000)
    expect(o.guided.campaign?.percentOff).toBe(30)
    expect(o.guided.campaign?.endsAt).toBe('2026-07-31T20:59:59.000Z')
    expect(o.guided.finalPriceRub).toBe(31500)
    expect(o.tiers.find((t) => t.id === 'guided')?.priceRub).toBe(45000)
    expect(o.tiers.find((t) => t.id === 'self')?.priceRub).toBe(0)
  })

  it('exposes the active cohort with honest seat count', async () => {
    const o = await getOffer()
    expect(o.cohort?.seatsTotal).toBe(20)
    expect(o.cohort?.startsAt).toBe('2026-09-07T00:00:00.000Z')
    expect(o.cohort!.seatsLeft).toBeGreaterThanOrEqual(0)
    expect(o.cohort!.seatsLeft).toBeLessThanOrEqual(20)
  })
})
