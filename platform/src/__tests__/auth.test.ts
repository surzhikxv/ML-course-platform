import { describe, it, expect, afterAll } from 'vitest'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import { registerSchema, loginSchema, topicEditSchema } from '@/lib/validators'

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

describe('email is normalized case-insensitively (bug 1)', () => {
  const email = 'case-test@demo.local'
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } })
  })
  it('register/login schemas trim and lowercase the email', () => {
    expect(registerSchema.parse({ name: 'Anna', email: '  Anna@Demo.Local ', password: 'pw12345678' }).email).toBe(
      'anna@demo.local',
    )
    expect(loginSchema.parse({ email: 'ANNA@DEMO.LOCAL', password: 'x' }).email).toBe('anna@demo.local')
  })
  it('a user stored under the normalized email is found via a differently-cased input', async () => {
    const passwordHash = await bcrypt.hash('pw12345678', 10)
    await prisma.user.create({ data: { name: 'Case', email, passwordHash, role: 'STUDENT' } })
    // registerAction normalizes via the schema before findUnique → mixed case resolves to the same row.
    const lookup = registerSchema.parse({ name: 'Case', email: 'Case-Test@Demo.Local', password: 'pw12345678' }).email
    const found = await prisma.user.findUnique({ where: { email: lookup } })
    expect(found?.email).toBe(email)
  })
})

describe('topic resource URLs reject dangerous schemes (bug 4)', () => {
  const base = { title: 'Тема', theme: 'theme text', practice: 'practice text', checkpointText: 'cp text' }
  const parse = (url: string) => topicEditSchema.safeParse({ ...base, resources: [{ label: 'l', url }] })
  it('accepts http(s) links', () => {
    expect(parse('https://example.com/a').success).toBe(true)
    expect(parse('http://example.com').success).toBe(true)
  })
  it('rejects javascript: and data: links', () => {
    expect(parse('javascript:alert(1)').success).toBe(false)
    expect(parse('data:text/html,<b>x</b>').success).toBe(false)
  })
})
