import { requireAdmin } from '@/lib/auth-guards'
import { AdminNav } from './AdminNav'

// Админка — всегда динамическая, без кеша.
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="flex flex-col gap-8">
      <AdminNav />
      {children}
    </div>
  )
}
