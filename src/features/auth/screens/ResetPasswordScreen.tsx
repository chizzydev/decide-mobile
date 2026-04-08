import { useEffect, useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { resetPassword } from '@/api/auth'
import { theme } from '@/constants/theme'
import { AuthCard } from '@/features/auth/components/AuthCard'
import { AuthField } from '@/features/auth/components/AuthField'
import { AuthPrimaryButton } from '@/features/auth/components/AuthPrimaryButton'
import { AuthScreenFrame } from '@/features/auth/components/AuthScreenFrame'

const PasswordToggle = ({
  visible,
  onPress,
}: {
  visible: boolean
  onPress: () => void
}) => (
  <Pressable onPress={onPress} hitSlop={8}>
    <Text style={{ fontSize: 12, color: theme.colors.accent, fontWeight: '700' }}>
      {visible ? 'Hide' : 'Show'}
    </Text>
  </Pressable>
)

export const ResetPasswordScreen = () => {
  const params = useLocalSearchParams<{ token?: string | string[] }>()
  const token = useMemo(() => {
    const raw = Array.isArray(params.token) ? params.token[0] : params.token
    return typeof raw === 'string' ? raw.trim() : ''
  }, [params.token])

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [validationMessage, setValidationMessage] = useState<string | null>(null)

  const resetPasswordMutation = useMutation({
    mutationFn: resetPassword,
  })

  useEffect(() => {
    if (!resetPasswordMutation.isSuccess) return

    const timeout = setTimeout(() => {
      router.replace('/login')
    }, 2500)

    return () => clearTimeout(timeout)
  }, [resetPasswordMutation.isSuccess])

  const errorMessage =
    validationMessage ||
    (resetPasswordMutation.isError
      ? (resetPasswordMutation.error as Error).message
      : null)

  const handleSubmit = () => {
    setValidationMessage(null)

    if (!token) {
      setValidationMessage('This reset link is invalid or has expired.')
      return
    }

    if (password !== confirmPassword) {
      setValidationMessage('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setValidationMessage('Password must be at least 8 characters.')
      return
    }

    resetPasswordMutation.mutate({
      token,
      password,
    })
  }

  return (
    <AuthScreenFrame
      title="Set a new password"
      subtitle="Choose a strong password for your account."
      footer={
        <Text style={{ fontSize: 14, color: theme.colors.inkSoft }}>
          Ready to sign in?{' '}
          <Link href="/login" style={{ color: theme.colors.accent, fontWeight: '600' }}>
            Back to sign in
          </Link>
        </Text>
      }
    >
      <AuthCard>
        {resetPasswordMutation.isSuccess ? (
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
                fontWeight: '700',
                color: theme.colors.ink,
                textAlign: 'center',
              }}
            >
              Password updated
            </Text>

            <Text
              style={{
                fontSize: 14,
                lineHeight: 20,
                color: theme.colors.inkSoft,
                textAlign: 'center',
              }}
            >
              Your password has been reset successfully. Taking you back to sign in...
            </Text>

            <Link
              href="/login"
              style={{ fontSize: 14, color: theme.colors.accent, fontWeight: '600' }}
            >
              Sign in now
            </Link>
          </View>
        ) : !token ? (
          <View style={{ gap: theme.spacing.md }}>
            <View
              style={{
                gap: theme.spacing.xs,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: '#FDE68A',
                backgroundColor: theme.colors.warningSubtle,
                padding: theme.spacing.md,
              }}
            >
              <Text
                style={{
                  color: theme.colors.warning,
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  textTransform: 'uppercase',
                }}
              >
                Reset link unavailable
              </Text>
              <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                This reset link is invalid or has expired.
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Request a fresh password reset email and open the newest link to continue.
              </Text>
            </View>

            <AuthPrimaryButton
              label="Request a new reset link"
              onPress={() => router.replace('/forgot-password')}
            />
          </View>
        ) : (
          <View style={{ gap: theme.spacing.md }}>
            <AuthField
              label="New password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              rightAccessory={
                <PasswordToggle
                  visible={showPassword}
                  onPress={() => setShowPassword((current) => !current)}
                />
              }
            />

            <AuthField
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
              placeholder="Repeat your new password"
              rightAccessory={
                <PasswordToggle
                  visible={showConfirmPassword}
                  onPress={() => setShowConfirmPassword((current) => !current)}
                />
              }
            />

            {errorMessage ? (
              <Text style={{ fontSize: 14, color: theme.colors.error }}>{errorMessage}</Text>
            ) : null}

            <AuthPrimaryButton
              label={resetPasswordMutation.isPending ? 'Updating...' : 'Update password'}
              disabled={resetPasswordMutation.isPending}
              onPress={handleSubmit}
            />
          </View>
        )}
      </AuthCard>
    </AuthScreenFrame>
  )
}
