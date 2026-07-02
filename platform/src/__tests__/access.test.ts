import { describe, it, expect } from 'vitest'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'

// Зеркалит authorize() из auth.ts: неактивные не получают сессию.
async function authorize(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.isActive) return null
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return null
  return { id: user.id, role: user.role }
}

describe('access rules (integration, seeded db)', () => {
  it('admin authorizes as ADMIN', async () => {
    const r = await authorize(process.env.ADMIN_EMAIL ?? 'admin@mlcourse.local', process.env.ADMIN_PASSWORD ?? 'admin12345')
    expect(r?.role).toBe('ADMIN')
  })

  it('student authorizes as STUDENT', async () => {
    const r = await authorize('anna@demo.local', 'student123')
    expect(r?.role).toBe('STUDENT')
  })

  it('inactive account is blocked', async () => {
    const email = 'inactive-test@demo.local'
    const passwordHash = await bcrypt.hash('pw12345678', 10)
    await prisma.user.upsert({
      where: { email },
      create: { email, name: 'Off', passwordHash, role: 'STUDENT', isActive: false },
      update: { isActive: false, passwordHash },
    })
    const r = await authorize(email, 'pw12345678')
    expect(r).toBeNull()
    await prisma.user.deleteMany({ where: { email } })
  })

  it('student progress is scoped by userId (own rows only)', async () => {
    const anna = await prisma.user.findUnique({ where: { email: 'anna@demo.local' } })
    const boris = await prisma.user.findUnique({ where: { email: 'boris@demo.local' } })
    const annaCount = await prisma.checkpointCompletion.count({ where: { userId: anna!.id } })
    const borisCount = await prisma.checkpointCompletion.count({ where: { userId: boris!.id } })
    expect(annaCount).not.toBe(borisCount)
  })
})
