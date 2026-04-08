export const formatGb = (value: number | null | undefined): string | null => {
  if (typeof value !== 'number') return null
  return `${value}GB`
}

export const formatMah = (value: number | null | undefined): string | null => {
  if (typeof value !== 'number') return null
  return `${value.toLocaleString('en-NG')}mAh`
}

export const formatMp = (value: number | null | undefined): string | null => {
  if (typeof value !== 'number') return null
  return `${value}MP`
}

export const formatHz = (value: number | null | undefined): string | null => {
  if (typeof value !== 'number') return null
  return `${value}Hz`
}
