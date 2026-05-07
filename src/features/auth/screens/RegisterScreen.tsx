import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Href, Link, router, useLocalSearchParams } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { loginWithGoogle, register } from '@/api/auth'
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

export const RegisterScreen = () => {
  const params = useLocalSearchParams<{ redirectTo?: string | string[] }>()
  const setSession = useAuthStore((state) => state.setSession)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const redirectTo = getPostAuthRedirect(params.redirectTo)
  const googleAuthState = getNativeGoogleAuthState()

  const completeSession = async (session: Awaited<ReturnType<typeof register>>) => {
    await setSession({
      user: session.user,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    })
    router.replace(redirectTo as Href)
  }

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: () => {
      router.replace(
        `/login?registered=1&email=${encodeURIComponent(email)}&redirectTo=${encodeURIComponent(redirectTo)}` as Href
      )
    },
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
      title="Create your account"
      subtitle="Set price alerts, write reviews, and save phones"
      footer={
        <Text style={{ fontSize: 14, color: theme.colors.inkSoft }}>
          Already have an account?{' '}
          <Link
            href={`/login?redirectTo=${encodeURIComponent(redirectTo)}`}
            style={{ color: theme.colors.accent, fontWeight: '600' }}
          >
            Sign in
          </Link>
        </Text>
      }
    >
      <AuthCard>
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
            label="Display name"
            value={displayName}
            onChangeText={setDisplayName}
            autoComplete="name"
            placeholder="Your name"
          />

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
            autoComplete="new-password"
            placeholder="At least 8 characters"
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

          <AuthField
            label="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            autoComplete="new-password"
            placeholder="Type it again"
            rightAccessory={
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowConfirmPassword((current) => !current)}
                hitSlop={8}
              >
                <Text style={{ fontSize: 12, color: theme.colors.accent, fontWeight: '600' }}>
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            }
          />

          {formError || registerMutation.isError || googleMutation.isError ? (
            <Text style={{ fontSize: 14, color: theme.colors.error }}>
              {formError ?? ((googleMutation.error ?? registerMutation.error) as Error).message}
            </Text>
          ) : null}

          <AuthPrimaryButton
            label={registerMutation.isPending ? 'Creating account...' : 'Create account'}
            disabled={registerMutation.isPending}
            onPress={() => {
              setFormError(null)

              if (password !== confirmPassword) {
                setFormError('The two passwords do not match.')
                return
              }

              registerMutation.mutate({
                email,
                password,
                display_name: displayName.trim() || undefined,
              })
            }}
          />
        </View>
      </AuthCard>
    </AuthScreenFrame>
  )
}
