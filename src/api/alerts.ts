import { delVoid, get, post } from '@/api/client'
import {
  AlertEntitlement,
  AlertPremiumCheckout,
  CreatePriceAlertInput,
  PriceAlert,
} from '@/types/domain'

export const myPriceAlertsQueryKey = (userId: string | null | undefined) =>
  ['alerts-me', userId ?? 'guest'] as const

export const createPriceAlert = (input: CreatePriceAlertInput): Promise<PriceAlert> =>
  post<PriceAlert, CreatePriceAlertInput>('/alerts/me', input)

export const getMyPriceAlerts = (): Promise<PriceAlert[]> =>
  get<PriceAlert[]>('/alerts/me')

export const deleteMyPriceAlert = (id: number): Promise<void> =>
  delVoid(`/alerts/me/${id}`)

export const getMyAlertEntitlement = (): Promise<AlertEntitlement> =>
  get<AlertEntitlement>('/billing/alerts/me/entitlement')

export const createAlertPremiumCheckout = (): Promise<AlertPremiumCheckout> =>
  post<AlertPremiumCheckout, Record<string, never>>(
    '/billing/alerts/premium/checkout',
    {}
  )

export const verifyAlertPremiumCheckout = (
  reference: string
): Promise<{
  status: 'successful' | 'failed' | 'pending' | 'abandoned'
  provider_status?: string
  entitlement: AlertEntitlement
  expires_at?: string
}> => get(`/billing/alerts/premium/verify/${encodeURIComponent(reference)}`)
