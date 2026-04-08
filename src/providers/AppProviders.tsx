import { PropsWithChildren, useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Platform, View } from 'react-native'
import { QueryClientProvider, focusManager } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'

import { getMobileMe } from '@/api/auth'
import { theme } from '@/constants/theme'
import { appQueryClient } from '@/providers/query-client'
import { useAuthStore } from '@/store/auth-store'
import { ApiError } from '@/types/api'

const isSessionInvalidationError = (error: unknown) =>
  error instanceof ApiError && [401, 403, 404].includes(error.status)

export const AppProviders = ({ children }: PropsWithChildren) => {
  const hydrate = useAuthStore((state) => state.hydrate)
  const hydrated = useAuthStore((state) => state.hydrated)
  const accessToken = useAuthStore((state) => state.accessToken)
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const [sessionReady, setSessionReady] = useState(false)
  const syncPromiseRef = useRef<Promise<void> | null>(null)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const syncSession = useCallback(
    async ({ markReady = false }: { markReady?: boolean } = {}) => {
      if (!hydrated) {
        if (markReady) setSessionReady(false)
        return
      }

      if (!accessToken && !refreshToken) {
        if (markReady) setSessionReady(true)
        return
      }

      if (syncPromiseRef.current) {
        await syncPromiseRef.current
        if (markReady) setSessionReady(true)
        return
      }

      const run = (async () => {
        try {
          const user = await getMobileMe()
          await setSession({ user })
        } catch (error) {
          if (isSessionInvalidationError(error)) {
            await clearSession()
            appQueryClient.clear()
          }
        } finally {
          syncPromiseRef.current = null
          if (markReady) setSessionReady(true)
        }
      })()

      syncPromiseRef.current = run
      await run
    },
    [hydrated, accessToken, refreshToken, setSession, clearSession]
  )

  useEffect(() => {
    if (!hydrated) {
      setSessionReady(false)
      return
    }

    void syncSession({ markReady: true })
  }, [hydrated, accessToken, refreshToken, syncSession])

  useEffect(() => {
    if (Platform.OS === 'web') return

    const subscription = AppState.addEventListener('change', (status) => {
      const focused = status === 'active'
      focusManager.setFocused(focused)

      if (focused) {
        void syncSession()
      }
    })

    return () => {
      subscription.remove()
    }
  }, [syncSession])

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={appQueryClient}>
        <StatusBar style="dark" />
        {hydrated && sessionReady ? (
          children
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.canvas,
            }}
          >
            <ActivityIndicator color={theme.colors.accentDeep} />
          </View>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
