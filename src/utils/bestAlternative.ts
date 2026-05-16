import type { PhoneDetail, PhoneSummary } from '@/types/domain'

const lowestPrice = (phone: Pick<PhoneSummary, 'prices'>) => {
  const values = phone.prices
    .filter((price) => price.in_stock && price.price_ngn > 0)
    .map((price) => price.price_ngn)
  return values.length ? Math.min(...values) : null
}

const score = (phone: PhoneSummary, referencePrice: number | null) => {
  const price = lowestPrice(phone)
  const valueScore = phone.score_value * 8
  const specScore =
    phone.score_battery * 2 +
    phone.score_camera * 2 +
    phone.score_performance * 2 +
    phone.score_build
  const riskPenalty = phone.gray_market_risk === 'high' ? 14 : phone.gray_market_risk === 'medium' ? 7 : 0
  const priceCloseness =
    price && referencePrice
      ? Math.max(0, 30 - Math.abs(price - referencePrice) / Math.max(referencePrice, 1) * 60)
      : 8

  return valueScore + specScore + priceCloseness - riskPenalty
}

export const getBestAlternative = (
  phone: PhoneDetail,
  candidates: PhoneSummary[],
  referencePrice: number | null
) => {
  const best = candidates
    .filter((candidate) => candidate.slug !== phone.slug)
    .map((candidate) => ({ candidate, score: score(candidate, referencePrice) }))
    .sort((left, right) => right.score - left.score)[0]?.candidate

  if (!best) return null

  const bestPrice = lowestPrice(best)
  const isCrossOs = best.os_type !== phone.os_type
  const reasons = [
    best.score_value >= phone.score_value
      ? 'It has a stronger or similar value score in the same buying lane.'
      : 'It is close enough to pressure-test before you commit.',
    bestPrice && referencePrice
      ? bestPrice <= referencePrice
        ? 'It is currently cheaper or level on trusted tracked pricing.'
        : 'It costs more, so the upgrade must justify the jump.'
      : 'Tracked price context is still thin, so compare carefully.',
  ]
  const cautions = [
    isCrossOs
      ? 'Switching between iPhone and Android changes resale, accessories, apps, and daily habits.'
      : 'Same-OS does not mean same ownership cost; check support, repair, and variant.',
    best.gray_market_risk !== 'low'
      ? 'Its gray-market risk still needs verification before buying.'
      : 'Low risk is not zero risk; confirm store, variant, warranty, and stock.',
  ]

  return { phone: best, price: bestPrice, reasons, cautions, isCrossOs }
}
