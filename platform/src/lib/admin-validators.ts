import { z } from 'zod'

/** '' | null | undefined → null; иначе значение как есть (для необязательных полей). */
const emptyToNull = (v: unknown) => (v === '' || v === undefined || v === null ? null : v)

export const percentOffField = z.coerce.number().int().min(1, 'От 1%').max(90, 'До 90%')
export const priceRubField = z.coerce.number().int().min(0).max(100_000_000)
export const seatsField = z.coerce.number().int().min(0).max(100_000)
const optionalMaxUses = z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(1_000_000).nullable())
const optionalDateString = z.preprocess(emptyToNull, z.string().nullable())
const optionalNote = z.preprocess(emptyToNull, z.string().max(500).nullable())

export const guidedPriceSchema = z.object({ priceRub: priceRubField })

export const campaignCreateSchema = z.object({
  name: z.string().trim().min(2, 'Название минимум 2 символа').max(160),
  percentOff: percentOffField,
  startsAt: optionalDateString,
  endsAt: z.string().trim().min(1, 'Укажите дату окончания'),
  active: z.boolean().optional(),
})
export const campaignUpdateSchema = campaignCreateSchema.extend({ id: z.string().min(1) })

export const promoCreateSchema = z.object({
  code: z.string().trim().min(2, 'Код минимум 2 символа').max(60),
  percentOff: percentOffField,
  maxUses: optionalMaxUses,
  expiresAt: optionalDateString,
  active: z.boolean().optional(),
  note: optionalNote,
})
export const promoUpdateSchema = promoCreateSchema.extend({ id: z.string().min(1) })

export const cohortSaveSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(2, 'Название минимум 2 символа').max(160),
  startsAt: z.string().trim().min(1, 'Укажите дату старта'),
  seatsTotal: seatsField,
  active: z.boolean().optional(),
})

export const setActiveSchema = z.object({ id: z.string().min(1), active: z.boolean() })

export const applicationStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['NEW', 'CONTACTED', 'PAID', 'DECLINED']),
})

export const applicationNoteSchema = z.object({
  id: z.string().min(1),
  adminNote: z.preprocess(emptyToNull, z.string().max(2000).nullable()),
})
