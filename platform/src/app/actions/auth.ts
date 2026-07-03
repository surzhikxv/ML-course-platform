'use server'
import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import { registerSchema } from '@/lib/validators'
import { signIn } from '@/lib/auth'

export type RegisterState = { error?: string }
export type LoginState = { error?: string }

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Проверьте поля' }
  const { name, email, password } = parsed.data
  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) return { error: 'Пользователь с таким email уже есть' }
  const passwordHash = await bcrypt.hash(password, 10)
  try {
    await prisma.user.create({ data: { name, email, passwordHash, role: 'STUDENT' } })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { error: 'Пользователь с таким email уже есть' }
    }
    throw e
  }
  await signIn('credentials', { email, password, redirectTo: '/dashboard' })
  return {}
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { AuthError } = await import('next-auth')
  try {
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      redirectTo: '/dashboard',
    })
    return {}
  } catch (e) {
    if (e instanceof AuthError) return { error: 'Неверный email или пароль, либо аккаунт отключён' }
    throw e
  }
}
