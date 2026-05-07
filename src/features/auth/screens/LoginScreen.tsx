import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Href, Link, router, useLocalSearchParams } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { login, loginWithGoogle } from '@/api/auth'
import { MOBILE_CAPABILITIES } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { AuthCard } from '@/features/auth/components/AuthCard'
import { AuthDivider } from '@/features/auth/components/AuthDivider'
import { AuthField } from '@/features/auth/components/AuthField'
import { AuthPrimaryButton } from '@/features/auth/components/AuthPrimaryButton'
import { AuthScreenFrame } from '@/features/auth/components/AuthScreenFrame'
import { GoogleContinueButton } from '@/features/auth/components/GoogleContinueButton'
import {
  beginNativeGoogleSignIn,
  getNativeGoogleAuthState,
} from '@/features/auth/utils/nativeGoogleAuth'
import { getPostAuthRedirect } from '@/features/auth/utils/redirect'
import { useAuthStore } from '@/store/auth-store'

export const LoginScreen = () => {
  const params = useLocalSearchParams<{
    redirectTo?: string | string[]
    registered?: string | string[]
    email?: string | string[]
  }>()
  const setSession = useAuthStore((state) => state.setSession)
  const initialEmail = Array.isArray(params.email) ? params.email[0] : params.email
  const registered = (Array.isArray(params.registered) ? params.registered[0] : params.registered) === '1'
  const [email, setEmail] = useState(initialEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const redirectTo = getPostAuthRedirect(params.redirectTo)
  const googleAuthState = getNativeGoogleAuthState()

  const completeSession = async (session: Awaited<ReturnType<typeof login>>) => {
    await setSession({
      user: session.user,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    })
    router.replace(redirectTo as Href)
  }

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: completeSession,
  })

  const googleMutation = useMutation({
    mutationFn: async () => {
      const idToken = await beginNativeGoogleSignIn()
      return loginWithGoogle(idToken)
    },
    onSuccess: completeSession,
  })

  return (
    <AuthScreenFrame
      title="Welcome back"
      subtitle="Sign in to your account to continue"
      footer={
        <Text style={{ fontSize: 14, color: theme.colors.inkSoft }}>
          Don&apos;t have an account?{' '}
          <Link
            href={`/register?redirectTo=${encodeURIComponent(redirectTo)}`}
            style={{ color: theme.colors.accent, fontWeight: '600' }}
          >
            Create one
          </Link>
        </Text>
      }
    >
      <AuthCard>
        {registered ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: '#BBF7D0',
              backgroundColor: '#F0FDF4',
              borderRadius: theme.radii.sm,
              padding: theme.spacing.sm,
            }}
          >
            <Text style={{ fontSize: 14, color: '#166534' }}>
              Account created. Sign in to continue.
            </Text>
          </View>
        ) : null}

        <GoogleContinueButton
          disabled={!googleAuthState.canAttempt || googleMutation.isPending}
          loading={googleMutation.isPending}
          helperText={
            googleAuthState.canAttempt
              ? undefined
              : googleAuthState.helperText || MOBILE_CAPABILITIES.native_oauth.helperText
          }
          onPress={() => {
            if (!googleAuthState.canAttempt) return
            googleMutation.mutate()
          }}
        />

        <AuthDivider />

        <View style={{ gap: theme.spacing.md }}>
          <AuthField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            placeholder="you@example.com"
          />

          <AuthField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoComplete="password"
            placeholder="Password"
            rightAccessory={
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowPassword((current) => !current)}
                hitSlop={8}
              >
                <Text style={{ fontSize: 12, color: theme.colors.accent, fontWeight: '600' }}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            }
          />

          <Link href="/forgot-password" style={{ fontSize: 12, color: theme.colors.accent }}>
            Forgot password?
          </Link>

          {loginMutation.isError || googleMutation.isError ? (
            <Text style={{ fontSize: 14, color: theme.colors.error }}>
              {((googleMutation.error ?? loginMutation.error) as Error).message}
            </Text>
          ) : null}

          <AuthPrimaryButton
            label={loginMutation.isPending ? 'Signing in...' : 'Sign in'}
            disabled={loginMutation.isPending}
            onPress={() => loginMutation.mutate({ email, password })}
          />
        </View>
      </AuthCard>
    </AuthScreenFrame>
  )
}
