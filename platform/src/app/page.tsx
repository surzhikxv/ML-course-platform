import type { Metadata } from 'next'
import { MarketingShell } from '@/components/marketing/MarketingShell'

export const metadata: Metadata = {
  title: 'ML-инженер с нуля — маршрут на 72 недели до найма',
  description:
    'Онлайн-курс «ML-инженер с нуля»: 12 модулей, 72 недели, 5 проектов в портфолио. С нулевого кода до уровня, с которым проходят интервью на junior ML/AI-инженера в зарубежной компании.',
}

export default function Home() {
  return <MarketingShell />
}
