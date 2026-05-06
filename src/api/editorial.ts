import { get } from '@/api/client'
import { BuyNowWaitResponse, StillWorthItResponse } from '@/types/domain'

export const getBuyNowWait = (slug: string): Promise<BuyNowWaitResponse> =>
  get<BuyNowWaitResponse>(`/editorial/phones/${slug}/buy-now-or-wait`)

export const getStillWorthIt = (slug: string): Promise<StillWorthItResponse> =>
  get<StillWorthItResponse>(`/editorial/phones/${slug}/still-worth-it`)
