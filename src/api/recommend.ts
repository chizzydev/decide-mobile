import { post } from '@/api/client'
import { RecommendationResult, UserPreferences } from '@/types/domain'

export const getRecommendations = (
  preferences: UserPreferences
): Promise<RecommendationResult> => post<RecommendationResult, UserPreferences>('/recommend', preferences)
