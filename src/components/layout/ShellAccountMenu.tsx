import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { usePathname, useRouter } from 'expo-router'
import { Linking, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { logoutMobileSession } from '@/api/auth'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { getWebAppUrl } from '@/utils/webApp'

const adminSummary = 'Overview, reviews, users, phones, alerts, audit, and sync.'

const MenuAction = ({
  label,
  description,
  tone = 'default',
  disabled = false,
  onPress,
}: {
  label: string
  description?: string
  tone?: 'default' | 'danger'
  disabled?: boolean
  onPress: () => void
}) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => ({
      gap: 2,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radii.lg,
      backgroundColor:
        pressed && !disabled
          ? tone === 'danger'
            ? theme.colors.errorSubtle
            : theme.colors.accentSubtle
          : 'transparent',
      opacity: disabled ? 0.5 : 1,
    })}
  >
    <Text
      style={{
        color: tone === 'danger' ? theme.colors.error : theme.colors.ink,
        fontSize: 14,
        fontWeight: '700',
      }}
    >
      {label}
    </Text>
    {description ? (
      <Text style={{ color: theme.colors.inkSoft, fontSize: 11, lineHeight: 17 }}>
        {description}
      </Text>
    ) : null}
  </Pressable>
)

export const ShellAccountMenu = () => {
  const router = useRouter()
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const user = useAuthStore((state) => state.user)
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const clearSession = useAuthStore((state) => state.clearSession)
  const [open, setOpen] = useState(false)
  const menuWidth = Math.min(252, width - theme.spacing.md * 2)

  const initials = useMemo(() => {
    const source = user?.display_name?.trim() || user?.email || '?'
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
    }

    return source.slice(0, 2).toUpperCase()
  }, [user?.display_name, user?.email])
  const adminDashboardUrl = useMemo(
    () =>
      user?.role === 'admin'
        ? getWebAppUrl('/admin', { allowDevFallback: true })
        : null,
    [user?.role]
  )

  const close = () => setOpen(false)
  const signInRedirect =
    pathname && !pathname.startsWith('/login') && !pathname.startsWith('/register')
      ? pathname
      : '/assistant'

  const openRoute = (path: '/account' | '/saved' | '/alerts') => {
    close()
    router.push(path)
  }

  const openAdminDashboard = async () => {
    if (!adminDashboardUrl) return

    close()
    await Linking.openURL(adminDashboardUrl.url)
  }

  const logoutMutation = useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await logoutMobileSession(refreshToken)
      }
    },
    onSettled: async () => {
      close()
      await clearSession()
      queryClient.clear()
      router.replace('/assistant')
    },
  })

  if (!user) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign in to your Decide account"
        onPress={() =>
          router.push(`/login?redirectTo=${encodeURIComponent(signInRedirect)}`)
        }
        style={({ pressed }) => ({
          minHeight: 32,
          borderRadius: theme.radii.md,
          paddingHorizontal: theme.spacing.xs,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.92 : 1,
        })}
      >
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, fontWeight: '700' }}>
          Sign in
        </Text>
      </Pressable>
    )
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open account menu"
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          width: 34,
          height: 34,
          borderRadius: theme.radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.accentBrand,
          borderWidth: open ? 1 : 0,
          borderColor: theme.colors.accentHover,
          opacity: pressed ? 0.92 : 1,
        })}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>{initials}</Text>
      </Pressable>

      <Modal
        animationType="fade"
        transparent
        statusBarTranslucent
        visible={open}
        onRequestClose={close}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.04)' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close account menu"
            onPress={close}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
            }}
          />

          <View
            style={{
              paddingTop: insets.top + theme.spacing.xs,
              paddingHorizontal: theme.spacing.md,
              alignItems: 'flex-end',
            }}
          >
            <View
              style={{
                width: menuWidth,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: theme.colors.canvas,
                paddingVertical: 6,
                shadowColor: '#0F172A',
                shadowOpacity: 0.1,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8,
              }}
            >
              <View
                style={{
                  gap: 4,
                  paddingHorizontal: theme.spacing.md,
                  paddingTop: theme.spacing.sm,
                  paddingBottom: theme.spacing.sm,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.stroke,
                }}
              >
                <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                  {user.display_name || 'My account'}
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }} numberOfLines={1}>
                  {user.email}
                </Text>
                <Text
                  style={{
                    color: theme.colors.inkMuted,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                  }}
                >
                  {user.provider === 'google' ? 'Google account' : 'Email account'}
                </Text>
              </View>

              <MenuAction
                label="My account"
                description="Profile, security, and signed-in devices."
                onPress={() => openRoute('/account')}
              />
              <MenuAction
                label="Watchlist"
                description="Saved phones, alert coverage, and market movement."
                onPress={() => openRoute('/saved')}
              />
              <MenuAction
                label="My Alerts"
                description="Manage the alerts owned by this account."
                onPress={() => openRoute('/alerts')}
              />
              {user.role === 'admin' ? (
                <MenuAction
                  label="Admin dashboard"
                  description={
                    adminDashboardUrl
                      ? adminDashboardUrl.source === 'configured'
                        ? adminSummary
                        : 'Open the local web admin at /admin. Keep the web app on port 3000 and run adb reverse tcp:3000 tcp:3000 for phone testing.'
                      : 'Admin stays on the web. Add EXPO_PUBLIC_WEB_APP_URL to this build to open the real dashboard from mobile.'
                  }
                  disabled={!adminDashboardUrl}
                  onPress={() => {
                    void openAdminDashboard()
                  }}
                />
              ) : null}

              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: theme.colors.stroke,
                  marginTop: 4,
                  paddingTop: 4,
                }}
              >
                <MenuAction
                  label={logoutMutation.isPending ? 'Signing out...' : 'Sign out'}
                  description="Remove this Decide session from the current device."
                  tone="danger"
                  disabled={logoutMutation.isPending}
                  onPress={() => logoutMutation.mutate()}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  )
}
