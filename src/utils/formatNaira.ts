const nairaPrefix = '\u20A6'

const formatCompactValue = (value: number): string => {
  const rounded = Number(value.toFixed(1))
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export const formatCompactNaira = (amount: number | null | undefined): string => {
  if (typeof amount !== 'number') return 'Price unavailable'

  if (amount >= 1_000_000) {
    return `${nairaPrefix}${formatCompactValue(amount / 1_000_000)}M`
  }

  if (amount >= 1_000) {
    return `${nairaPrefix}${formatCompactValue(amount / 1_000)}k`
  }

  return `${nairaPrefix}${Math.round(amount).toLocaleString('en-NG')}`
}

export const formatFullNaira = (amount: number | null | undefined): string => {
  if (typeof amount !== 'number') return 'Price unavailable'
  return `${nairaPrefix}${Math.round(amount).toLocaleString('en-NG')}`
}
