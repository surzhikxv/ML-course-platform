import type { ApplicationStatus } from '@prisma/client'

/** Порядок статусов заявки для селектов/фильтров. */
export const STATUS_VALUES = ['NEW', 'CONTACTED', 'PAID', 'DECLINED'] as const satisfies readonly ApplicationStatus[]

/** Русские подписи статусов. */
export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  NEW: 'Новая',
  CONTACTED: 'Связались',
  PAID: 'Оплачено',
  DECLINED: 'Отклонена',
}

export function isApplicationStatus(v: string | null | undefined): v is ApplicationStatus {
  return !!v && (STATUS_VALUES as readonly string[]).includes(v)
}
