import type { CurrentPrice } from '@/types/domain'

export interface MarketConfidence {
  label:
    | 'Trusted-store consistency'
    | 'Stable price'
    | 'Unstable price'
    | 'Suspicious spread'
    | 'Weak stock'
  detail: string
  signals: Array<[string, string]>
  tone: 'good' | 'caution' | 'weak'
}

const DAY_MS = 24 * 60 * 60 * 1000

const formatAge = (value: string | null) => {
  if (!value) return 'No fresh check'
  const ageDays = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / DAY_MS))
  if (ageDays === 0) return 'Fresh'
  if (ageDays === 1) return '1 day old'
  return `${ageDays} days old`
}

export const getMarketConfidence = (prices: CurrentPrice[]): MarketConfidence | null => {
  const trusted = prices.filter((price) => price.price_ngn > 0 && price.store !== 'jiji')
  if (trusted.length === 0) return null

  const inStock = trusted.filter((price) => price.in_stock)
  const freshest = trusted
    .map((price) => price.scraped_at)
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ?? null

  if (inStock.length < 1) {
    return {
      label: 'Weak stock',
      detail: 'No trusted store is clearly in stock, so the price needs manual confirmation.',
      signals: [
        ['Trusted stores', String(trusted.length)],
        ['Live stock', '0 in stock'],
        ['Freshness', formatAge(freshest)],
      ],
      tone: 'weak',
    }
  }

  const values = inStock.map((price) => price.price_ngn)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const spreadPercent = low > 0 ? ((high - low) / low) * 100 : 0
  const storeCount = new Set(inStock.map((price) => price.store)).size

  if (storeCount < 2) {
    return {
      label: 'Weak stock',
      detail: 'Only one trusted live store is available, so Decide cannot fully confirm the market range.',
      signals: [
        ['Trusted stores', `${storeCount} live`],
        ['Live stock', `${inStock.length} tracked`],
        ['Freshness', formatAge(freshest)],
      ],
      tone: 'weak',
    }
  }

  if (spreadPercent >= 18) {
    return {
      label: 'Suspicious spread',
      detail: 'Trusted stores are far apart. Check variant, seller, and stock before treating either price as final.',
      signals: [
        ['Trusted stores', `${storeCount} live`],
        ['Spread', `${Math.round(spreadPercent)}%`],
        ['Freshness', formatAge(freshest)],
      ],
      tone: 'caution',
    }
  }

  if (spreadPercent <= 6) {
    return {
      label: 'Trusted-store consistency',
      detail: 'Jumia and Slot are close enough that Decide has stronger confidence in the retail range.',
      signals: [
        ['Trusted stores', `${storeCount} live`],
        ['Spread', `${Math.round(spreadPercent)}%`],
        ['Freshness', formatAge(freshest)],
      ],
      tone: 'good',
    }
  }

  return {
    label: 'Stable price',
    detail: 'Trusted stores are not identical, but the current range looks usable for buying context.',
    signals: [
      ['Trusted stores', `${storeCount} live`],
      ['Spread', `${Math.round(spreadPercent)}%`],
      ['Freshness', formatAge(freshest)],
    ],
    tone: 'caution',
  }
}

export const getMarketConfidenceColors = (tone: MarketConfidence['tone']) => {
  if (tone === 'good') {
    return { borderColor: '#99F6E4', backgroundColor: '#F0FDFA', textColor: '#0D9488' }
  }
  if (tone === 'weak') {
    return { borderColor: '#CBD5E1', backgroundColor: '#F1F5F9', textColor: '#334155' }
  }
  return { borderColor: '#FDE68A', backgroundColor: '#FFFBEB', textColor: '#B45309' }
}
