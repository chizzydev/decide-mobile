import { get } from '@/api/client'
import { PhoneDetail, PhoneMarketplaceOffersResponse, PhoneSummary } from '@/types/domain'

export interface PhoneFilters {
  [key: string]: string | number | boolean | undefined
  os_type?: 'android' | 'ios'
  brand_slug?: string
  min_price?: number
  max_price?: number
  search?: string
  is_featured?: boolean
  limit?: number
  offset?: number
}

export const getPhones = (filters?: PhoneFilters): Promise<PhoneSummary[]> =>
  get<PhoneSummary[]>('/phones', filters)

export const getFeaturedPhones = (): Promise<PhoneSummary[]> =>
  get<PhoneSummary[]>('/phones/featured')

export const searchPhones = (q: string): Promise<PhoneSummary[]> =>
  get<PhoneSummary[]>('/phones/search', { q })

export const getPhoneBySlug = (slug: string): Promise<PhoneDetail> =>
  get<PhoneDetail>(`/phones/${slug}`)

export const getPhoneMarketplaceOffers = (
  slug: string
): Promise<PhoneMarketplaceOffersResponse> =>
  get<PhoneMarketplaceOffersResponse>(`/phones/${slug}/marketplace-offers`)
