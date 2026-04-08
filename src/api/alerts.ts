import { delVoid, get, post } from '@/api/client'
import { CreatePriceAlertInput, PriceAlert } from '@/types/domain'

export const myPriceAlertsQueryKey = (userId: string | null | undefined) =>
  ['alerts-me', userId ?? 'guest'] as const

export const createPriceAlert = (input: CreatePriceAlertInput): Promise<PriceAlert> =>
  post<PriceAlert, CreatePriceAlertInput>('/alerts/me', input)

export const getMyPriceAlerts = (): Promise<PriceAlert[]> =>
  get<PriceAlert[]>('/alerts/me')

export const deleteMyPriceAlert = (id: number): Promise<void> =>
  delVoid(`/alerts/me/${id}`)
