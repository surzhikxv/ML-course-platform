'use client'
import { useActionState } from 'react'
import Link from 'next/link'
import { Eyebrow } from './ui'
import { WavyUnderline } from './WavyUnderline'

type Action = (prev: { error?: string }, fd: FormData) => Promise<{ error?: string }>

export function AuthForm({ mode, action }: { mode: 'login' | 'register'; action: Action }) {
  const [state, formAction, pending] = useActionState(action, {})
  const isRegister = mode === 'register'
  return (
    <main className="content-wrap flex min-h-dvh flex-col items-center justify-center py-16">
      <div className="w-full max-w-md rounded-card border border-border bg-surface p-8 shadow-card">
        <Eyebrow>{isRegister ? 'РЕГИСТРАЦИЯ' : 'ВХОД'}</Eyebrow>
        <h1 className="mt-4 text-2xl font-semibold">
          <span className="relative inline-block">
            {isRegister ? 'Создать аккаунт' : 'С возвращением'}
            <WavyUnderline />
          </span>
        </h1>
        <form action={formAction} className="mt-8 flex flex-col gap-4">
          {isRegister && <Field label="Имя" name="name" type="text" autoComplete="name" />}
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field
            label="Пароль"
            name="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          {state.error && (
            <p role="alert" className="rounded-btn border border-accent/40 bg-accent/10 px-3 py-2 text-sm text-accent-text">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="mt-2 inline-flex items-center justify-center rounded-btn bg-accent px-5 py-3 text-sm font-medium text-on-accent shadow-glow transition-all hover:-translate-y-0.5 hover:bg-accent-hover disabled:opacity-60"
          >
            {pending ? 'Секунду…' : isRegister ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          {isRegister ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
          <Link href={isRegister ? '/login' : '/register'} className="text-accent-text hover:underline">
            {isRegister ? 'Войти' : 'Зарегистрироваться'}
          </Link>
        </p>
      </div>
      <Link href="/" className="mt-6 text-sm text-muted hover:text-text">
        ← На главную
      </Link>
    </main>
  )
}

function Field(props: { label: string; name: string; type: string; autoComplete?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{props.label}</span>
      <input
        required
        name={props.name}
        type={props.type}
        autoComplete={props.autoComplete}
        className="rounded-btn border border-border bg-surface2 px-3.5 py-2.5 text-text outline-none transition-colors focus-visible:border-accent"
      />
    </label>
  )
}
