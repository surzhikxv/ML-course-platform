import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().min(2, 'Имя минимум 2 символа').max(80),
  email: z.string().trim().toLowerCase().email('Неверный email').max(160),
  password: z.string().min(8, 'Пароль минимум 8 символов').max(200),
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Неверный email'),
  password: z.string().min(1, 'Введите пароль'),
})

export const topicEditSchema = z.object({
  title: z.string().min(2).max(200),
  theme: z.string().min(2),
  practice: z.string().min(2),
  checkpointText: z.string().min(2),
  resources: z
    .array(
      z.object({
        label: z.string().min(1),
        url: z
          .string()
          .url('Неверная ссылка')
          .refine((u) => /^https?:\/\//i.test(u), 'Ссылка должна начинаться с http:// или https://'),
      }),
    )
    .max(30),
})

export const moduleEditSchema = z.object({
  title: z.string().min(2).max(200),
  goal: z.string().min(2),
  artifact: z.string().min(1),
  intro: z.string().optional().nullable(),
  aiNote: z.string().optional().nullable(),
})

export type RegisterInput = z.infer<typeof registerSchema>
