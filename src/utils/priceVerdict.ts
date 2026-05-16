import type { CurrentPrice, PriceDropRadarItem } from '@/types/domain'

export type PriceVerdictLabel = 'Great deal' | 'Fair price' | 'Overpriced'

export interface PriceVerdict {
  label: PriceVerdictLabel
  detail: string
  tone: 'good' | 'fair' | 'bad'
}

const getTrustedPrices = (prices: CurrentPrice[]) =>
  prices
    .filter((price) => price.price_ngn > 0 && price.in_stock && price.store !== 'jiji')
    .map((price) => price.price_ngn)

export const getPriceVerdict = (
  price: number | null | undefined,
  prices: CurrentPrice[]
): PriceVerdict | null => {
  if (!price || price <= 0) return null

  const trustedPrices = getTrustedPrices(prices)
  if (trustedPrices.length < 2) {
    return {
      label: 'Fair price',
      detail: 'Only one trusted live store is available, so treat this as context, not proof.',
      tone: 'fair',
    }
  }

  const lowest = Math.min(...trustedPrices)
  const highest = Math.max(...trustedPrices)
  const spread = highest - lowest

  if (price <= lowest * 1.03) {
    return {
      label: 'Great deal',
      detail: 'This is near the lowest trusted live price Decide can see for this configuration.',
      tone: 'good',
    }
  }

  if (spread > 0 && price >= lowest * 1.12 && price >= lowest + 25_000) {
    return {
      label: 'Overpriced',
      detail: 'A trusted store is meaningfully cheaper right now, so confirm variant and seller before paying.',
      tone: 'bad',
    }
  }

  return {
    label: 'Fair price',
    detail: 'This sits inside the current trusted-store range Decide is tracking.',
    tone: 'fair',
  }
}

export const getDealPriceVerdict = (deal: PriceDropRadarItem): PriceVerdict | null => {
  const dropAmount = Math.abs(deal.change_amount_ngn)
  if (dropAmount <= 0) return null

  const percent = Math.abs(deal.change_percent ?? 0)
  if (dropAmount >= 25_000 || percent >= 8) {
    return {
      label: 'Great deal',
      detail: 'This is a meaningful tracked drop, but still confirm the exact variant before paying.',
      tone: 'good',
    }
  }

  if (dropAmount >= 5_000 || percent >= 3) {
    return {
      label: 'Fair price',
      detail: 'The price moved down enough to check, but compare nearby options before acting.',
      tone: 'fair',
    }
  }

  return null
}

export const getPriceVerdictColors = (tone: PriceVerdict['tone']) => {
  if (tone === 'good') {
    return { borderColor: '#99F6E4', backgroundColor: '#F0FDFA', textColor: '#0D9488' }
  }
  if (tone === 'bad') {
    return { borderColor: '#FECACA', backgroundColor: '#FEF2F2', textColor: '#DC2626' }
  }
  return { borderColor: '#FDE68A', backgroundColor: '#FFFBEB', textColor: '#B45309' }
}
