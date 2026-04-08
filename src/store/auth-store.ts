import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { create } from 'zustand'

import { PublicUser } from '@/types/domain'

const sessionStorageKey = 'decide.mobile.session'

interface StoredSession {
  user: PublicUser | null
  accessToken: string | null
  refreshToken: string | null
}

interface AuthState extends StoredSession {
  hydrated: boolean
  hydrate: () => Promise<void>
  setSession: (session: Partial<StoredSession>) => Promise<void>
  clearSession: () => Promise<void>
}

const emptySession: StoredSession = {
  user: null,
  accessToken: null,
  refreshToken: null,
}

const getStorageItemAsync = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return null

    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  }

  return SecureStore.getItemAsync(key)
}

const setStorageItemAsync = async (
  key: string,
  value: string | null
): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return

    try {
      if (value == null) {
        window.localStorage.removeItem(key)
      } else {
        window.localStorage.setItem(key, value)
      }
    } catch {
      // Ignore web storage failures in private mode or blocked storage contexts.
    }

    return
  }

  if (value == null) {
    await SecureStore.deleteItemAsync(key)
    return
  }

  await SecureStore.setItemAsync(key, value)
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...emptySession,
  hydrated: false,

  hydrate: async () => {
    const raw = await getStorageItemAsync(sessionStorageKey)

    if (!raw) {
      set({ ...emptySession, hydrated: true })
      return
    }

    try {
      const parsed = JSON.parse(raw) as StoredSession
      set({
        ...emptySession,
        ...parsed,
        hydrated: true,
      })
    } catch {
      await setStorageItemAsync(sessionStorageKey, null)
      set({ ...emptySession, hydrated: true })
    }
  },

  setSession: async (session) => {
    const next = {
      user: session.user ?? get().user,
      accessToken: session.accessToken ?? get().accessToken,
      refreshToken: session.refreshToken ?? get().refreshToken,
    }

    await setStorageItemAsync(sessionStorageKey, JSON.stringify(next))
    set(next)
  },

  clearSession: async () => {
    await setStorageItemAsync(sessionStorageKey, null)
    set(emptySession)
  },
}))
