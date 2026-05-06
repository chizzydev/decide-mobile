export type PriceFreshnessTone = 'fresh' | 'aging' | 'stale'

export interface PriceFreshness {
  tone: PriceFreshnessTone
  label: string
  helper: string
  ageDays: number | null
}

const DAY_MS = 24 * 60 * 60 * 1000

export const getPriceFreshness = (scrapedAt?: string | null): PriceFreshness => {
  if (!scrapedAt) {
    return {
      tone: 'stale',
      label: 'No recent check',
      helper: 'No fresh tracked store check is available yet.',
      ageDays: null,
    }
  }

  const checkedAt = new Date(scrapedAt).getTime()

  if (Number.isNaN(checkedAt)) {
    return {
      tone: 'stale',
      label: 'Check unknown',
      helper: 'Use this as tracked price context until the next store refresh confirms timing.',
      ageDays: null,
    }
  }

  const ageDays = Math.max(0, Math.floor((Date.now() - checkedAt) / DAY_MS))

  if (ageDays <= 3) {
    return {
      tone: 'fresh',
      label: 'Fresh',
      helper: 'Checked recently enough to treat as current context.',
      ageDays,
    }
  }

  if (ageDays <= 10) {
    return {
      tone: 'aging',
      label: 'Aging',
      helper: 'Latest tracked store check is getting older, so treat tight differences as context.',
      ageDays,
    }
  }

  return {
    tone: 'stale',
    label: 'Stale',
    helper: 'Old tracked check. Reconfirm before buying.',
    ageDays,
  }
}

export const getFreshestScrapedAt = (
  prices: Array<{ scraped_at?: string | null }>
): string | null => {
  const timestamps = prices
    .map((price) => price.scraped_at)
    .filter((value): value is string => Boolean(value))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())

  return timestamps[0] ?? null
}
