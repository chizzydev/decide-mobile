import { theme } from '@/constants/theme'

export const getMatchTone = (matchPercentage: number): string => {
  if (matchPercentage >= 90) return 'Excellent match'
  if (matchPercentage >= 80) return 'Strong match'
  if (matchPercentage >= 70) return 'Good fit'
  return 'Possible fit'
}

export const getMatchColor = (matchPercentage: number): string => {
  if (matchPercentage >= 90) return theme.colors.success
  if (matchPercentage >= 80) return theme.colors.accentBrand
  if (matchPercentage >= 70) return theme.colors.warning
  return theme.colors.inkSoft
}
