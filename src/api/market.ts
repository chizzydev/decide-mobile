import { get } from '@/api/client'
import {
  MarketplaceLeadsResponse,
  PhoneOsType,
  PhonePriceHistoryResponse,
  PriceDropRadarResponse,
  StoreType,
} from '@/types/domain'

export interface PriceHistoryQuery {
  days?: number
  store?: StoreType
  variant_id?: number
}

export interface PriceDropRadarQuery {
  limit?: number
  os_type?: PhoneOsType
  brand_slug?: string
  max_price?: number
  min_drop_ngn?: number
}

export const getPhonePriceHistory = (
  slug: string,
  query: PriceHistoryQuery = {}
): Promise<PhonePriceHistoryResponse> =>
  get<PhonePriceHistoryResponse>(`/market/phones/${slug}/price-history`, {
    days: query.days,
    store: query.store,
    variant_id: query.variant_id,
  })

export const getPriceDropRadar = (
  query: PriceDropRadarQuery = {}
): Promise<PriceDropRadarResponse> =>
  get<PriceDropRadarResponse>('/market/deals/radar', {
    limit: query.limit,
    os_type: query.os_type,
    brand_slug: query.brand_slug,
    max_price: query.max_price,
    min_drop_ngn: query.min_drop_ngn,
  })

export const getMarketplaceLeads = (limit = 12): Promise<MarketplaceLeadsResponse> =>
  get<MarketplaceLeadsResponse>('/market/marketplace-leads', { limit })
