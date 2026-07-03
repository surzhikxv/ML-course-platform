import { MarketingShell } from '@/components/marketing/MarketingShell'
import { getOffer, DEFAULT_TIERS, DEFAULT_GUIDED_PRICE, type Offer } from '@/lib/offer'

/** Лендинг ревалидируется раз в минуту: свежие цена/скидка/места из БД. */
export const revalidate = 60

/**
 * Запасной оффер, если БД недоступна на этапе статической генерации (в Docker
 * build база не поднята). На рантайме ISR подтянет реальные данные из БД.
 */
const FALLBACK_OFFER: Offer = {
  tiers: DEFAULT_TIERS,
  guided: { basePriceRub: DEFAULT_GUIDED_PRICE, finalPriceRub: DEFAULT_GUIDED_PRICE, campaign: null },
  cohort: null,
}

export default async function Home() {
  let offer: Offer
  try {
    offer = await getOffer()
  } catch {
    offer = FALLBACK_OFFER
  }
  return <MarketingShell offer={offer} />
}
