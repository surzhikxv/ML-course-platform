import type { Metadata } from 'next'
import { AuthForm } from '@/components/AuthForm'
import { registerAction } from '@/app/actions/auth'

export const metadata: Metadata = {
  title: 'Регистрация — ML-курс',
  description: 'Регистрация в платформе курса «ML-инженер с нуля».',
}

export default function RegisterPage() {
  return <AuthForm mode="register" action={registerAction} />
}
