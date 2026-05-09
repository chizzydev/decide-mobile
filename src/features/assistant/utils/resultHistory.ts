import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

import type { RecommendationResult } from '@/types/domain'

const HISTORY_KEY_PREFIX = 'decide.recommendationHistory'
const HISTORY_LIMIT = 20

export interface RecommendationHistoryItem {
  id: string
  created_at: string
  title: string
  subtitle: string
  top_phone_name: string | null
  top_phone_slug: string | null
  budget_max: number
  usage_type: string
  os_type: string
}

const getStorageKey = (userId: string) => `${HISTORY_KEY_PREFIX}.${userId}`

const readRaw = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.localStorage.getItem(key)
  }

  return SecureStore.getItemAsync(key)
}

const writeRaw = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.localStorage.setItem(key, value)
    return
  }

  await SecureStore.setItemAsync(key, value)
}

export const getRecommendationHistory = async (
  userId: string
): Promise<RecommendationHistoryItem[]> => {
  const raw = await readRaw(getStorageKey(userId))
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw) as RecommendationHistoryItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export const saveRecommendationResult = async (
  userId: string,
  result: RecommendationResult
): Promise<RecommendationHistoryItem[]> => {
  const topPhone = result.recommendations[0] ?? null
  const item: RecommendationHistoryItem = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    created_at: new Date().toISOString(),
    title: topPhone ? `Top pick: ${topPhone.name}` : 'Recommendation result',
    subtitle: `${result.preferences.os_type === 'ios' ? 'iPhone' : 'Android'} up to ${result.preferences.budget_max.toLocaleString('en-NG')} for ${result.preferences.usage_type}`,
    top_phone_name: topPhone?.name ?? null,
    top_phone_slug: topPhone?.slug ?? null,
    budget_max: result.preferences.budget_max,
    usage_type: result.preferences.usage_type,
    os_type: result.preferences.os_type,
  }
  const previous = await getRecommendationHistory(userId)
  const next = [item, ...previous].slice(0, HISTORY_LIMIT)

  await writeRaw(getStorageKey(userId), JSON.stringify(next))
  return next
}
