import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'

export default function AccountTabScreen() {
  const user = useAuthStore((state) => state.user)
  const clearSession = useAuthStore((state) => state.clearSession)

  return (
    <AppScreen
      title="Account"
      subtitle="Login and register are wired against the existing auth endpoints, but secure token-based mobile account flows still need backend work."
    >
      <View
        style={{
          padding: theme.spacing.lg,
          borderRadius: theme.radii.card,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          gap: theme.spacing.sm,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
          {user ? user.display_name || user.email : 'Not signed in'}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
          {user
            ? `Signed in with ${user.provider}.`
            : 'Use the current login flow for basic session persistence while we wait for dedicated mobile tokens.'}
        </Text>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Link href="/(auth)/login" asChild>
          <Pressable
            style={{
              padding: theme.spacing.md,
              borderRadius: theme.radii.card,
              backgroundColor: theme.colors.accentDeep,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>
              Log in
            </Text>
          </Pressable>
        </Link>

        <Link href="/(auth)/register" asChild>
          <Pressable
            style={{
              padding: theme.spacing.md,
              borderRadius: theme.radii.card,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
            }}
          >
            <Text style={{ color: theme.colors.ink, fontWeight: '700', textAlign: 'center' }}>
              Create account
            </Text>
          </Pressable>
        </Link>

        {user ? (
          <Pressable
            onPress={() => {
              void clearSession()
            }}
            style={{
              padding: theme.spacing.md,
              borderRadius: theme.radii.card,
              backgroundColor: '#F3E3DA',
            }}
          >
            <Text style={{ color: theme.colors.accentDeep, fontWeight: '700', textAlign: 'center' }}>
              Clear local session
            </Text>
          </Pressable>
        ) : null}
      </View>
    </AppScreen>
  )
}
