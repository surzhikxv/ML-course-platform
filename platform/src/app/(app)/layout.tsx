import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth-guards'
import { AppShell } from '@/components/AppShell'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return <AppShell isAdmin={user.role === 'ADMIN'}>{children}</AppShell>
}
