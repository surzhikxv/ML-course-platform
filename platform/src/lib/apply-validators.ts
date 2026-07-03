import { z } from 'zod'

/** Валидация заявки на тариф guided (server-side). */
export const applySchema = z.object({
  name: z.string().trim().min(2, 'Укажите имя (минимум 2 символа)').max(120),
  contact: z.string().trim().min(3, 'Укажите контакт для связи (телефон, email или @ник)').max(200),
  comment: z.string().trim().max(2000).optional(),
  promoCode: z.string().trim().max(60).optional(),
  website: z.string().max(200).optional(), // honeypot — у людей всегда пуст
})

export type ApplyParsed = z.infer<typeof applySchema>
