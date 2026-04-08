import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Linking, Text, TextInput, View } from 'react-native'

import {
  changeMobilePassword,
  deleteMobileAccount,
  getMobileSessions,
  logoutMobileSession,
  revokeMobileSessionById,
  revokeOtherMobileSessions,
  updateMobileProfile,
} from '@/api/auth'
import { AccountSummaryCard } from '@/components/account/AccountSummaryCard'
import { EmptyState, ErrorState } from '@/components/feedback/FeedbackStates'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import {
  beginNativeGoogleSignIn,
  getNativeGoogleAuthState,
} from '@/features/auth/utils/nativeGoogleAuth'
import { useAuthStore } from '@/store/auth-store'
import { MobileSessionSummary } from '@/types/domain'
import { getWebAppUrl } from '@/utils/webApp'

type InlineNoticeTone = 'success' | 'error' | 'info' | 'warning'

const adminRows = [
  ['Overview', 'Reviews'],
  ['Users', 'Phones'],
  ['Brands', 'Alerts'],
  ['Audit Log', 'Price Sync'],
]

const inlineNoticeStyles: Record<
  InlineNoticeTone,
  { borderColor: string; backgroundColor: string; eyebrowColor: string; titleColor: string }
> = {
  success: {
    borderColor: '#BBF7D0',
    backgroundColor: theme.colors.successSubtle,
    eyebrowColor: theme.colors.success,
    titleColor: theme.colors.success,
  },
  error: {
    borderColor: '#FECACA',
    backgroundColor: theme.colors.errorSubtle,
    eyebrowColor: theme.colors.error,
    titleColor: theme.colors.error,
  },
  info: {
    borderColor: theme.colors.stroke,
    backgroundColor: theme.colors.accentSubtle,
    eyebrowColor: theme.colors.accentBrand,
    titleColor: theme.colors.ink,
  },
  warning: {
    borderColor: '#FDE68A',
    backgroundColor: theme.colors.warningSubtle,
    eyebrowColor: theme.colors.warning,
    titleColor: theme.colors.warning,
  },
}

const InlineNotice = ({
  tone,
  title,
  message,
  eyebrow,
}: {
  tone: InlineNoticeTone
  title: string
  message: string
  eyebrow?: string
}) => {
  const styles = inlineNoticeStyles[tone]

  return (
    <View
      style={{
        gap: theme.spacing.xs,
        borderWidth: 1,
        borderColor: styles.borderColor,
        borderRadius: theme.radii.lg,
        padding: theme.spacing.md,
        backgroundColor: styles.backgroundColor,
      }}
    >
      {eyebrow ? (
        <Text
          style={{
            color: styles.eyebrowColor,
            fontSize: 12,
            fontWeight: '800',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </Text>
      ) : null}
      <Text
        style={{
          color: styles.titleColor,
          fontSize: 13,
          fontWeight: '800',
          lineHeight: 20,
        }}
      >
        {title}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {message}
      </Text>
    </View>
  )
}

const Field = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  helperText,
}: {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder: string
  secureTextEntry?: boolean
  helperText?: string
}) => (
  <View style={{ gap: theme.spacing.xs }}>
    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
      {label}
    </Text>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.inkMuted}
      secureTextEntry={secureTextEntry}
      autoCapitalize="none"
      style={{
        minHeight: 48,
        borderRadius: theme.radii.lg,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        backgroundColor: theme.colors.surface,
        paddingHorizontal: theme.spacing.md,
        color: theme.colors.ink,
        fontSize: 14,
      }}
    />
    {helperText ? (
      <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
        {helperText}
      </Text>
    ) : null}
  </View>
)

const formatSessionDateTime = (value: string | null) => {
  if (!value) return 'Not recorded yet'

  return new Date(value).toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const SessionRow = ({
  session,
  isRevoking,
  onRevoke,
}: {
  session: MobileSessionSummary
  isRevoking: boolean
  onRevoke: () => void
}) => (
  <View
    style={{
      gap: theme.spacing.xs,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      borderRadius: theme.radii.lg,
      padding: theme.spacing.md,
      backgroundColor: theme.colors.surface,
    }}
  >
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
          {session.current ? 'This device' : 'Signed-in device'}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
          Last used {formatSessionDateTime(session.last_used_at)}
        </Text>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
          Started {formatSessionDateTime(session.created_at)}
        </Text>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
          Refresh valid until {formatSessionDateTime(session.expires_at)}
        </Text>
      </View>
      {!session.current ? (
        <AppButton
          variant="ghost"
          disabled={isRevoking}
          loading={isRevoking}
          onPress={onRevoke}
        >
          {isRevoking ? 'Revoking...' : 'Revoke'}
        </AppButton>
      ) : (
        <View
          style={{
            borderRadius: theme.radii.pill,
            backgroundColor: theme.colors.accentSubtle,
            paddingHorizontal: theme.spacing.sm,
            paddingVertical: 6,
          }}
        >
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 11,
              fontWeight: '800',
              textTransform: 'uppercase',
            }}
          >
            Current
          </Text>
        </View>
      )}
    </View>
  </View>
)

export const AccountScreen = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const setSession = useAuthStore((state) => state.setSession)
  const clearSession = useAuthStore((state) => state.clearSession)
  const capabilityCopy = getMobileCapabilityCopy('account_parity', Boolean(user))
  const [displayName, setDisplayName] = useState(user?.display_name ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteCurrentPassword, setDeleteCurrentPassword] = useState('')
  const [profileMessage, setProfileMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [passwordMessage, setPasswordMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [accountMessage, setAccountMessage] = useState<string | null>(null)
  const [sessionMessage, setSessionMessage] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null)
  const isGoogleUser = user?.provider === 'google'
  const googleAuthState = getNativeGoogleAuthState()
  const sessionsQueryKey = ['mobile-account-sessions', user?.id ?? 'guest']
  const adminDashboardUrl = useMemo(
    () =>
      user?.role === 'admin'
        ? getWebAppUrl('/admin', { allowDevFallback: true })
        : null,
    [user?.role]
  )
  const initials = useMemo(() => {
    const source = user?.display_name?.trim() || user?.email || '?'
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
    }

    return source.slice(0, 2).toUpperCase()
  }, [user?.display_name, user?.email])
  const accountOverviewMessage = useMemo(
    () =>
      isGoogleUser
        ? 'Signed in with Google. Your saved phones, alerts, reviews, and security controls all stay tied to this Decide account.'
        : 'Signed in with email and password. Your saved phones, alerts, reviews, and security controls all stay tied to this Decide account.',
    [isGoogleUser]
  )

  const sessionsQuery = useQuery({
    queryKey: sessionsQueryKey,
    queryFn: getMobileSessions,
    enabled: Boolean(user),
  })

  const logoutMutation = useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await logoutMobileSession(refreshToken)
      }
    },
    onSettled: async () => {
      await clearSession()
      queryClient.clear()
      router.replace('/assistant')
    },
  })

  const profileMutation = useMutation({
    mutationFn: updateMobileProfile,
    onSuccess: async (updatedUser) => {
      setProfileMessage({
        tone: 'success',
        text: 'Profile updated successfully.',
      })
      setAccountMessage(null)
      await setSession({ user: updatedUser })
    },
    onError: (error) => {
      setProfileMessage({
        tone: 'error',
        text: (error as Error).message,
      })
    },
  })

  const passwordMutation = useMutation({
    mutationFn: changeMobilePassword,
    onSuccess: () => {
      setPasswordMessage({
        tone: 'success',
        text: 'Password changed successfully.',
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setAccountMessage(null)
    },
    onError: (error) => {
      setPasswordMessage({
        tone: 'error',
        text: (error as Error).message,
      })
    },
  })

  const deleteAccountMutation = useMutation({
    mutationFn: deleteMobileAccount,
    onSuccess: async () => {
      setAccountMessage(null)
      await clearSession()
      queryClient.clear()
      router.replace('/assistant')
    },
    onError: (error) => {
      setAccountMessage((error as Error).message)
    },
  })

  const revokeSessionMutation = useMutation({
    mutationFn: revokeMobileSessionById,
    onSuccess: async (result) => {
      setSessionMessage({
        tone: 'success',
        text: result.revoked_current_session
          ? 'This device session was revoked. Please sign in again.'
          : 'The selected device session has been revoked.',
      })

      if (result.revoked_current_session) {
        await clearSession()
        queryClient.clear()
        router.replace('/login?redirectTo=%2Faccount')
        return
      }

      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey })
      setRevokingSessionId(null)
    },
    onError: (error) => {
      setSessionMessage({
        tone: 'error',
        text: (error as Error).message,
      })
      setRevokingSessionId(null)
    },
  })

  const revokeOtherSessionsMutation = useMutation({
    mutationFn: revokeOtherMobileSessions,
    onSuccess: async (result) => {
      setSessionMessage({
        tone: 'success',
        text:
          result.revoked_count > 0
            ? `Revoked ${result.revoked_count} other session${result.revoked_count === 1 ? '' : 's'}.`
            : 'No other active sessions were found.',
      })
      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey })
    },
    onError: (error) => {
      setSessionMessage({
        tone: 'error',
        text: (error as Error).message,
      })
    },
  })

  const handleSaveProfile = () => {
    setProfileMessage(null)
    setAccountMessage(null)

    const trimmed = displayName.trim()
    if (trimmed.length < 2) {
      setProfileMessage({
        tone: 'error',
        text: 'Display name must be at least 2 characters.',
      })
      return
    }

    profileMutation.mutate({ display_name: trimmed })
  }

  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value)
    setProfileMessage(null)
  }

  const handleCurrentPasswordChange = (value: string) => {
    setCurrentPassword(value)
    setPasswordMessage(null)
  }

  const handleNewPasswordChange = (value: string) => {
    setNewPassword(value)
    setPasswordMessage(null)
  }

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value)
    setPasswordMessage(null)
  }

  const handleDeleteConfirmationChange = (value: string) => {
    setDeleteConfirmation(value)
    setAccountMessage(null)
  }

  const handleDeleteCurrentPasswordChange = (value: string) => {
    setDeleteCurrentPassword(value)
    setAccountMessage(null)
  }

  const handleChangePassword = () => {
    setPasswordMessage(null)
    setAccountMessage(null)

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        tone: 'error',
        text: 'New passwords do not match.',
      })
      return
    }

    if (newPassword.length < 8) {
      setPasswordMessage({
        tone: 'error',
        text: 'Password must be at least 8 characters.',
      })
      return
    }

    passwordMutation.mutate({
      current_password: currentPassword,
      new_password: newPassword,
    })
  }

  const canDeleteAccount = deleteConfirmation.trim().toUpperCase() === 'DELETE'
  const sessions = sessionsQuery.data ?? []
  const currentSession = sessions.find((session) => session.current) ?? null
  const otherSessions = sessions.filter((session) => !session.current)

  return (
    <AppScreen
      title="Account"
      subtitle="Profile, security, and account activity for your Decide account."
    >
      {!user ? (
        <EmptyState
          eyebrow={capabilityCopy.eyebrow}
          title={capabilityCopy.title}
          message={capabilityCopy.message}
          actions={[
            {
              label: 'Log in',
              onPress: () => router.push(`/login?redirectTo=${encodeURIComponent('/account')}`),
            },
            {
              label: 'Create account',
              onPress: () => router.push(`/register?redirectTo=${encodeURIComponent('/account')}`),
              variant: 'secondary',
            },
          ]}
        />
      ) : (
        <>
          <SurfaceCard style={{ gap: theme.spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: theme.radii.pill,
                  backgroundColor: theme.colors.accentBrand,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>
                  {initials}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text
                  style={{
                    color: theme.colors.accentBrand,
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}
                >
                  {capabilityCopy.eyebrow}
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
                  {user.display_name || user.email}
                </Text>
                <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
                  {accountOverviewMessage}
                </Text>
              </View>
            </View>
          </SurfaceCard>

          <SurfaceCard style={{ gap: theme.spacing.md }}>
            <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>
              Profile
            </Text>

            <Field
              label="Display name"
              value={displayName}
              onChangeText={handleDisplayNameChange}
              placeholder="Your name"
              helperText="Used across saved phones, reviews, and the Decide account surface."
            />

            <View style={{ gap: 4 }}>
              <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                Email
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {user.email}
              </Text>
            </View>

            {profileMessage ? (
              <InlineNotice
                tone={profileMessage.tone}
                title={
                  profileMessage.tone === 'success'
                    ? 'Profile updated'
                    : 'Could not save profile'
                }
                message={profileMessage.text}
              />
            ) : null}

            <AppButton
              fullWidth
              loading={profileMutation.isPending}
              disabled={profileMutation.isPending}
              onPress={handleSaveProfile}
            >
              {profileMutation.isPending ? 'Saving...' : 'Save changes'}
            </AppButton>
          </SurfaceCard>

          <SurfaceCard style={{ gap: theme.spacing.sm }}>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
              Password
            </Text>

            {isGoogleUser ? (
              <InlineNotice
                tone="info"
                eyebrow="Managed by Google"
                title="Password changes happen in your Google account."
                message="This Decide account uses Google sign-in, so there is no separate password to update inside the mobile app."
              />
            ) : (
              <View style={{ gap: theme.spacing.md }}>
                <Field
                  label="Current password"
                  value={currentPassword}
                  onChangeText={handleCurrentPasswordChange}
                  placeholder="Current password"
                  secureTextEntry
                />
                <Field
                  label="New password"
                  value={newPassword}
                  onChangeText={handleNewPasswordChange}
                  placeholder="At least 8 characters"
                  secureTextEntry
                />
                <Field
                  label="Confirm new password"
                  value={confirmPassword}
                  onChangeText={handleConfirmPasswordChange}
                  placeholder="Repeat the new password"
                  secureTextEntry
                />

                {passwordMessage ? (
                  <InlineNotice
                    tone={passwordMessage.tone}
                    title={
                      passwordMessage.tone === 'success'
                        ? 'Password updated'
                        : 'Could not update password'
                    }
                    message={passwordMessage.text}
                  />
                ) : null}

                <AppButton
                  fullWidth
                  loading={passwordMutation.isPending}
                  disabled={passwordMutation.isPending}
                  onPress={handleChangePassword}
                >
                  {passwordMutation.isPending ? 'Updating...' : 'Update password'}
                </AppButton>
              </View>
            )}
          </SurfaceCard>

          <AccountSummaryCard
            eyebrow="Account links"
            title="Jump to the account-owned parts of Decide"
            message="Saved phones and price alerts now live in their own surfaces, but they still belong to this same authenticated Decide account."
            highlights={['Saved phones', 'Price alerts', 'Session security']}
            tone="neutral"
          >
            <View style={{ gap: theme.spacing.sm }}>
              <AppButton fullWidth variant="secondary" onPress={() => router.push('/alerts')}>
                Open alerts
              </AppButton>
              <AppButton fullWidth variant="ghost" onPress={() => router.push('/saved')}>
                Open saved phones
              </AppButton>
            </View>
          </AccountSummaryCard>

          {user.role === 'admin' ? (
            <SurfaceCard
              style={{
                gap: theme.spacing.md,
                borderColor: theme.colors.accent,
                backgroundColor: theme.colors.accentSubtle,
              }}
            >
              <View style={{ gap: 4 }}>
                <Text
                  style={{
                    color: theme.colors.accentBrand,
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}
                >
                  Admin access
                </Text>
                <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                  Admin dashboard
                </Text>
              </View>

              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                The website remains the source of truth for moderation, operations, and audit.
                Mobile keeps that destination discoverable without pretending it is a separate
                native admin app.
              </Text>

              <View style={{ gap: theme.spacing.xs }}>
                {adminRows.map((row) => (
                  <View key={row.join('-')} style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
                    {row.map((item) => (
                      <View
                        key={item}
                        style={{
                          flex: 1,
                          minHeight: 42,
                          borderRadius: theme.radii.lg,
                          borderWidth: 1,
                          borderColor: theme.colors.stroke,
                          backgroundColor: theme.colors.surface,
                          paddingHorizontal: theme.spacing.sm,
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          style={{
                            color: theme.colors.ink,
                            fontSize: 12,
                            fontWeight: '700',
                            textAlign: 'center',
                          }}
                        >
                          {item}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>

              <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
                {adminDashboardUrl
                  ? adminDashboardUrl.source === 'configured'
                    ? 'This opens the real Decide admin dashboard in your browser.'
                    : 'This development build opens the local web admin at http://127.0.0.1:3000/admin. For phone testing, keep the web app running and use adb reverse tcp:3000 tcp:3000.'
                  : 'This build does not have a reachable web admin URL yet. Add EXPO_PUBLIC_WEB_APP_URL to open the real dashboard from mobile.'}
              </Text>

              <AppButton
                fullWidth
                variant="secondary"
                disabled={!adminDashboardUrl}
                onPress={() => {
                  if (!adminDashboardUrl) return
                  void Linking.openURL(adminDashboardUrl.url)
                }}
              >
                {adminDashboardUrl
                  ? adminDashboardUrl.source === 'configured'
                    ? 'Open admin dashboard'
                    : 'Open local admin dashboard'
                  : 'Admin dashboard unavailable'}
              </AppButton>
            </SurfaceCard>
          ) : null}

          <SurfaceCard style={{ gap: theme.spacing.md }}>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
              Session security
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Review where your Decide account is still signed in and revoke any other device session you no longer trust.
            </Text>

            {sessionsQuery.isLoading ? (
              <InlineNotice
                tone="info"
                title="Loading active sessions"
                message="Pulling the devices currently signed in to this Decide account."
              />
            ) : sessionsQuery.isError ? (
              <ErrorState
                align="start"
                title="Could not load sessions"
                message={
                  sessionsQuery.error instanceof Error
                    ? sessionsQuery.error.message
                    : 'Please try again in a moment.'
                }
              />
            ) : sessions.length === 0 ? (
              <ErrorState
                align="start"
                title="No active sessions found"
                message="If this device signed in before the latest security upgrade, sign out and sign in again to refresh session tracking."
              />
            ) : (
              <View style={{ gap: theme.spacing.sm }}>
                {currentSession ? (
                  <SessionRow
                    session={currentSession}
                    isRevoking={false}
                    onRevoke={() => undefined}
                  />
                ) : (
                  <ErrorState
                    align="start"
                    title="Current device not identified yet"
                    message="This usually means this session was created before the latest security upgrade. Signing in again will attach full session controls to this device."
                  />
                )}

                {otherSessions.length > 0 ? (
                  <>
                    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                      Other active sessions
                    </Text>
                    {otherSessions.map((session) => (
                      <SessionRow
                        key={session.id}
                        session={session}
                        isRevoking={
                          revokingSessionId === session.id &&
                          revokeSessionMutation.isPending
                        }
                        onRevoke={() => {
                          setSessionMessage(null)
                          setRevokingSessionId(session.id)
                          revokeSessionMutation.mutate(session.id)
                        }}
                      />
                    ))}
                    <AppButton
                      fullWidth
                      variant="secondary"
                      loading={revokeOtherSessionsMutation.isPending}
                      disabled={revokeOtherSessionsMutation.isPending}
                      onPress={() => {
                        setSessionMessage(null)
                        revokeOtherSessionsMutation.mutate()
                      }}
                    >
                      {revokeOtherSessionsMutation.isPending
                        ? 'Revoking other sessions...'
                        : 'Revoke other sessions'}
                    </AppButton>
                  </>
                ) : (
                  <InlineNotice
                    tone="info"
                    title="Only this device is active"
                    message="No other active Decide sessions are currently attached to this account."
                  />
                )}
              </View>
            )}

            {sessionMessage ? (
              <InlineNotice
                tone={sessionMessage.tone}
                title={
                  sessionMessage.tone === 'success'
                    ? 'Session security updated'
                    : 'Session action failed'
                }
                message={sessionMessage.text}
              />
            ) : null}
          </SurfaceCard>

          <SurfaceCard
            style={{
              gap: theme.spacing.md,
              borderColor: '#FECACA',
              backgroundColor: theme.colors.errorSubtle,
            }}
          >
            <Text style={{ color: theme.colors.error, fontSize: 15, fontWeight: '800' }}>
              Danger zone
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Deleting your account removes your Decide profile, saved phones, alerts, and reviews. This cannot be undone.
            </Text>

            <Field
              label="Type DELETE to confirm"
              value={deleteConfirmation}
              onChangeText={handleDeleteConfirmationChange}
              placeholder="DELETE"
              helperText="This extra confirmation helps prevent accidental account deletion."
            />

            {!isGoogleUser ? (
              <Field
                label="Current password"
                value={deleteCurrentPassword}
                onChangeText={handleDeleteCurrentPasswordChange}
                placeholder="Current password"
                secureTextEntry
                helperText="Credentials accounts must confirm the current password before deletion."
              />
            ) : googleAuthState.canAttempt ? (
              <InlineNotice
                tone="warning"
                eyebrow="Google re-auth"
                title="Google confirmation is required before deletion."
                message="When you continue, Decide will ask Google to confirm this destructive action on this Android device."
              />
            ) : (
              <ErrorState
                align="start"
                title="Google confirmation is not available here"
                message={googleAuthState.helperText}
              />
            )}

            {accountMessage ? (
              <InlineNotice
                tone="error"
                title="Could not delete account"
                message={accountMessage}
              />
            ) : null}

            <AppButton
              fullWidth
              variant="ghost"
              loading={deleteAccountMutation.isPending}
              disabled={
                !canDeleteAccount ||
                (isGoogleUser && !googleAuthState.canAttempt) ||
                (!isGoogleUser && deleteCurrentPassword.trim().length === 0) ||
                deleteAccountMutation.isPending
              }
              onPress={async () => {
                setAccountMessage(null)
                if (isGoogleUser) {
                  try {
                    const googleIdToken = await beginNativeGoogleSignIn()

                    deleteAccountMutation.mutate({
                      confirmation_text: deleteConfirmation.trim(),
                      google_id_token: googleIdToken,
                    })
                  } catch (error) {
                    setAccountMessage(
                      error instanceof Error
                        ? error.message
                        : 'Google confirmation could not be completed.'
                    )
                  }
                  return
                }

                deleteAccountMutation.mutate({
                  confirmation_text: deleteConfirmation.trim(),
                  current_password: deleteCurrentPassword,
                })
              }}
            >
              {deleteAccountMutation.isPending
                ? 'Deleting account...'
                : isGoogleUser
                  ? 'Confirm with Google and delete'
                  : 'Delete my account'}
            </AppButton>
          </SurfaceCard>

          <View style={{ gap: theme.spacing.sm }}>
            <AppButton
              fullWidth
              variant="ghost"
              onPress={() => {
                void logoutMutation.mutateAsync()
              }}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? 'Signing out...' : 'Sign out of this device'}
            </AppButton>
          </View>
        </>
      )}
    </AppScreen>
  )
}
