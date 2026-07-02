import { describe, it, expect, afterAll } from 'vitest'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'

describe('password hashing', () => {
  it('hash is not plaintext and verifies', async () => {
    const hash = await bcrypt.hash('secret123', 10)
    expect(hash).not.toBe('secret123')
    expect(await bcrypt.compare('secret123', hash)).toBe(true)
    expect(await bcrypt.compare('wrong', hash)).toBe(false)
  })
})

describe('user creation stores a hash (integration)', () => {
  const email = 'tmp-test@demo.local'
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } })
  })
  it('creates STUDENT with hashed password', async () => {
    const passwordHash = await bcrypt.hash('pw12345678', 10)
    const u = await prisma.user.create({ data: { name: 'T', email, passwordHash, role: 'STUDENT' } })
    expect(u.role).toBe('STUDENT')
    expect(u.passwordHash).not.toContain('pw12345678')
    expect(await bcrypt.compare('pw12345678', u.passwordHash)).toBe(true)
  })
})
