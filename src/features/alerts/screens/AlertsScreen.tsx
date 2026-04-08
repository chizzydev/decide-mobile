import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { deleteMyPriceAlert, getMyPriceAlerts, myPriceAlertsQueryKey } from '@/api/alerts'
import { AccountSummaryCard } from '@/components/account/AccountSummaryCard'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { PriceAlert } from '@/types/domain'
import { formatFullNaira } from '@/utils/formatNaira'

const AlertRow = ({
  alert,
  onRemove,
  removing,
}: {
  alert: PriceAlert
  onRemove: () => void
  removing: boolean
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          {alert.phone_name ?? `Phone #${alert.phone_id}`}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          Alert when price drops below{' '}
          <Text style={{ color: theme.colors.accentBrand, fontWeight: '700' }}>
            {formatFullNaira(alert.target_price)}
          </Text>
          {alert.store ? ` on ${STORE_LABELS[alert.store] ?? alert.store}` : ''}
        </Text>
      </View>
      <AppButton variant="ghost" onPress={onRemove} disabled={removing}>
        {removing ? 'Removing...' : 'Remove'}
      </AppButton>
    </View>
  </SurfaceCard>
)

export const AlertsScreen = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const [screenError, setScreenError] = useState<string | null>(null)
  const [screenErrorAt, setScreenErrorAt] = useState<number | null>(null)
  const alertsQueryKey = myPriceAlertsQueryKey(user?.id)

  const alertsQuery = useQuery({
    queryKey: alertsQueryKey,
    queryFn: getMyPriceAlerts,
    enabled: Boolean(user?.id),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteMyPriceAlert(id),
    onMutate: async (id: number) => {
      setScreenError(null)
      setScreenErrorAt(null)
      await queryClient.cancelQueries({ queryKey: alertsQueryKey })
      const previousAlerts = queryClient.getQueryData<PriceAlert[]>(alertsQueryKey) ?? []

      queryClient.setQueryData<PriceAlert[]>(
        alertsQueryKey,
        previousAlerts.filter((alert) => alert.id !== id)
      )

      return { previousAlerts }
    },
    onSuccess: () => {
      setScreenError(null)
      setScreenErrorAt(null)
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData<PriceAlert[]>(
        alertsQueryKey,
        context?.previousAlerts ?? []
      )
      setScreenError((error as Error).message)
      setScreenErrorAt(Date.now())
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: alertsQueryKey })
    },
  })

  const alerts = alertsQuery.data ?? []
  const activeAlertCount = alerts.length
  const hasAlerts = activeAlertCount > 0
  const isLoggedIn = Boolean(user?.email)
  const capabilityCopy = getMobileCapabilityCopy('authenticated_alerts', isLoggedIn)
  const signedInSummaryTitle = hasAlerts
    ? `${activeAlertCount} active alert${activeAlertCount === 1 ? '' : 's'}`
    : capabilityCopy.title
  const signedInSummaryMessage = hasAlerts
    ? 'Your alert list, targets, and removals are now handled as account-owned activity on mobile.'
    : capabilityCopy.message
  const helperCopy = useMemo(
    () =>
      isLoggedIn
        ? 'Track price drops tied to your Decide account.'
        : 'Sign in to create account-owned price alerts.',
    [isLoggedIn, user?.email]
  )

  useEffect(() => {
    if (
      screenError &&
      screenErrorAt &&
      !deleteMutation.isPending &&
      alertsQuery.isSuccess &&
      !alertsQuery.isError &&
      alertsQuery.dataUpdatedAt > screenErrorAt
    ) {
      setScreenError(null)
      setScreenErrorAt(null)
    }
  }, [
    alertsQuery.dataUpdatedAt,
    alertsQuery.isError,
    alertsQuery.isSuccess,
    deleteMutation.isPending,
    screenError,
    screenErrorAt,
  ])

  return (
    <AppScreen
      title="Price alerts"
      subtitle={helperCopy}
    >
      {!isLoggedIn ? (
        <AccountSummaryCard
          eyebrow={capabilityCopy.eyebrow}
          title={capabilityCopy.title}
          message={capabilityCopy.message}
          highlights={['3 active alerts', '5 creations / 24h', '1 minute cooldown']}
          footnote="Alerts now stay tied to your Decide account instead of raw email entry."
        >
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <View style={{ flex: 1 }}>
              <AppButton
                fullWidth
                variant="secondary"
                onPress={() => router.push('/login?redirectTo=%2Falerts')}
              >
                Sign in
              </AppButton>
            </View>
            <View style={{ flex: 1 }}>
              <AppButton
                fullWidth
                onPress={() => router.push('/register?redirectTo=%2Falerts')}
              >
                Create account
              </AppButton>
            </View>
          </View>
        </AccountSummaryCard>
      ) : (
        <AccountSummaryCard
          eyebrow={capabilityCopy.eyebrow}
          title={signedInSummaryTitle}
          message={signedInSummaryMessage}
          highlights={['Free plan: 3 active', '5 creations / 24h', '1 minute cooldown']}
          footnote={`Alert emails go to ${user?.email}.`}
        />
      )}

      {screenError ? (
        <ErrorState
          align="start"
          title="Alert action failed"
          message={screenError}
        />
      ) : null}

      {!isLoggedIn ? (
        <EmptyState
          title="Sign in to manage alerts"
          message="Decide now protects alert ownership through your account instead of raw email lookup."
          actions={[
            {
              label: 'Sign in',
              onPress: () => router.push('/login?redirectTo=%2Falerts'),
            },
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      ) : alertsQuery.isLoading ? (
        <LoadingState
          title="Loading alerts..."
          message="Pulling the active alert list tied to your Decide account."
        />
      ) : alertsQuery.isError && !hasAlerts ? (
        <ErrorState
          title="Could not load alerts"
          message={(alertsQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => void alertsQuery.refetch(),
            },
          ]}
        />
      ) : !hasAlerts ? (
        <EmptyState
          eyebrow="No alerts yet"
          title="No active price alerts yet"
          message="Browse phones and set a target price from the detail page to start tracking a drop on your account."
          actions={[
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          {alerts.map((alert) => (
            <AlertRow
              key={alert.id}
              alert={alert}
              removing={
                deleteMutation.isPending &&
                deleteMutation.variables === alert.id
              }
              onRemove={() => {
                setScreenError(null)
                deleteMutation.mutate(alert.id)
              }}
            />
          ))}
        </View>
      )}
    </AppScreen>
  )
}
