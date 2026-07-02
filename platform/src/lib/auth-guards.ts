import { redirect } from 'next/navigation'
import { auth } from './auth'

// basePath приложения фреймворк добавляет к пути редиректа сам — чистые пути.
/** Требует авторизованного пользователя; иначе → /login. */
export async function requireUser() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  return session.user
}

/** Требует роль ADMIN; иначе → /login или /dashboard. */
export async function requireAdmin() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'ADMIN') redirect('/dashboard')
  return session.user
}
