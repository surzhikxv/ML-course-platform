import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'

const { auth } = NextAuth(authConfig)

const PROTECTED = ['/dashboard', '/modules', '/lessons', '/profile', '/admin']

export default auth((req) => {
  const bp = req.nextUrl.basePath || ''
  // pathname может прийти как с basePath, так и без — нормализуем к пути приложения.
  let pathname = req.nextUrl.pathname
  if (bp && pathname.startsWith(bp)) pathname = pathname.slice(bp.length) || '/'

  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))
  if (!needsAuth) return

  // basePath приложения фреймворк добавляет к пути редиректа сам — указываем чистые пути.
  const user = req.auth?.user
  if (!user) {
    return Response.redirect(new URL('/login', req.nextUrl.origin))
  }
  if ((pathname === '/admin' || pathname.startsWith('/admin/')) && user.role !== 'ADMIN') {
    return Response.redirect(new URL('/dashboard', req.nextUrl.origin))
  }
})

export const config = {
  matcher: ['/dashboard/:path*', '/modules/:path*', '/lessons/:path*', '/profile/:path*', '/admin/:path*'],
}
