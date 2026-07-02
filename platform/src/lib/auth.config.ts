import type { NextAuthConfig } from 'next-auth'

/**
 * Edge-safe конфиг (без bcrypt/prisma): используется в middleware и
 * расширяется в auth.ts Credentials-провайдером.
 */
export const authConfig = {
  // За обратным прокси (nginx на thedialog.ru) доверяем Host-заголовку.
  // Внешний базовый URL (с сабпутём) задаётся через env AUTH_URL; Next снимает
  // app-basePath до хендлера, поэтому здесь basePath остаётся дефолтным /api/auth.
  trustHost: true,
  basePath: process.env.AUTH_BASE_PATH || `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/api/auth`,
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string }).id
        token.role = (user as { role: 'STUDENT' | 'ADMIN' }).role
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id
        session.user.role = token.role
      }
      return session
    },
  },
  providers: [],
} satisfies NextAuthConfig
