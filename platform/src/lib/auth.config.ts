import type { NextAuthConfig } from 'next-auth'

/**
 * Edge-safe конфиг (без bcrypt/prisma): используется в middleware и
 * расширяется в auth.ts Credentials-провайдером.
 */
export const authConfig = {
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
