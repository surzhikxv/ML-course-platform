import type { Metadata } from 'next'
import { AuthForm } from '@/components/AuthForm'
import { loginAction } from '@/app/actions/auth'

export const metadata: Metadata = {
  title: 'Вход — ML-курс',
  description: 'Вход в платформу курса «ML-инженер с нуля».',
}

export default function LoginPage() {
  return <AuthForm mode="login" action={loginAction} />
}
