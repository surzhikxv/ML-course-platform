import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = { title: 'ML-курс', description: 'ML-инженер с нуля' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}
