import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'expo-router'
import { Text, View } from 'react-native'

import { forgotPassword } from '@/api/auth'
import { theme } from '@/constants/theme'
import { AuthCard } from '@/features/auth/components/AuthCard'
import { AuthField } from '@/features/auth/components/AuthField'
import { AuthPrimaryButton } from '@/features/auth/components/AuthPrimaryButton'
import { AuthScreenFrame } from '@/features/auth/components/AuthScreenFrame'

export const ForgotPasswordScreen = () => {
  const [email, setEmail] = useState('')

  const forgotPasswordMutation = useMutation({
    mutationFn: forgotPassword,
  })

  return (
    <AuthScreenFrame
      title="Forgot your password?"
      subtitle="Use the email for your Decide password account. If you normally sign in with Google, go back and choose Google instead."
      footer={
        <Text style={{ fontSize: 14, color: theme.colors.inkSoft }}>
          Remembered it?{' '}
          <Link href="/login" style={{ color: theme.colors.accent, fontWeight: '600' }}>
            Sign in
          </Link>
        </Text>
      }
    >
      <AuthCard>
        {forgotPasswordMutation.isSuccess ? (
          <View style={{ gap: theme.spacing.md, alignItems: 'center' }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: theme.radii.pill,
                backgroundColor: theme.colors.accentSubtle,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.colors.accent }}>
                OK
              </Text>
            </View>

            <Text
              style={{
                fontSize: 14,
                fontWeight: '600',
                color: theme.colors.ink,
                textAlign: 'center',
              }}
            >
              Check your email
            </Text>

            <Text
              style={{
                fontSize: 14,
                lineHeight: 20,
                color: theme.colors.inkSoft,
                textAlign: 'center',
              }}
            >
              If a Decide password account exists for{' '}
              <Text style={{ color: theme.colors.ink, fontWeight: '500' }}>{email}</Text>, we&apos;ve
              sent a password reset link. If you usually sign in with Google, return and use
              Google sign-in instead.
            </Text>

            <Link
              href="/login"
              style={{ fontSize: 14, color: theme.colors.accent, fontWeight: '600' }}
            >
              Back to sign in
            </Link>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.md }}>
            <AuthField
              label="Email address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              placeholder="you@example.com"
            />

            <Text
              style={{
                fontSize: 13,
                lineHeight: 19,
                color: theme.colors.inkSoft,
              }}
            >
              Reset email is only for Decide password sign-in. Google accounts do not receive a
              password reset email.
            </Text>

            {forgotPasswordMutation.isError ? (
              <Text style={{ fontSize: 14, color: theme.colors.error }}>
                {(forgotPasswordMutation.error as Error).message}
              </Text>
            ) : null}

            <AuthPrimaryButton
              label={forgotPasswordMutation.isPending ? 'Sending...' : 'Send reset link'}
              disabled={forgotPasswordMutation.isPending}
              onPress={() => forgotPasswordMutation.mutate(email)}
            />
          </View>
        )}
      </AuthCard>
    </AuthScreenFrame>
  )
}
