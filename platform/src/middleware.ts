import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'

const { auth } = NextAuth(authConfig)

const PROTECTED = ['/dashboard', '/modules', '/lessons', '/profile', '/admin']

export default auth((req) => {
  const { pathname } = req.nextUrl
  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))
  if (!needsAuth) return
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
