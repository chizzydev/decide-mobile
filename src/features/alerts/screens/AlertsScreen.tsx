import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { deleteMyPriceAlert, getMyPriceAlerts, myPriceAlertsQueryKey } from '@/api/alerts'
import { getMyWatchlist, watchlistQueryKey } from '@/api/saved'
import { AccountSummaryCard } from '@/components/account/AccountSummaryCard'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { AlertPlanStatusCard } from '@/features/alerts/components/AlertPlanStatusCard'
import { PriceAlertSheet } from '@/features/phones/components/PriceAlertSheet'
import { useAuthStore } from '@/store/auth-store'
import { PriceAlert, WatchlistItem } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

import {
  getActiveAlertDecisionPlan,
  getPrimaryCompareAction,
  getRelevantAlertsForWatchItem,
  getWatchFocusedVariantLabel,
  getWatchlistCompareSuggestions,
  isWatchItemRecentlyCheaper,
} from '@/features/saved/utils/watchDecision'

const SummaryTile = ({ label, value }: { label: string; value: number | string }) => (
  <View
    style={{
      flex: 1,
      minWidth: 124,
      borderRadius: theme.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      backgroundColor: theme.colors.surface,
      padding: theme.spacing.md,
      gap: 6,
    }}
  >
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1,
        textTransform: 'uppercase',
      }}
    >
      {label}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
      {value}
    </Text>
  </View>
)

const findWatchItemForAlert = (alert: PriceAlert, items: WatchlistItem[]) =>
  items.find((item) => {
    if (item.phone_id !== alert.phone_id) return false
    if (!alert.variant_id) return true

    return alert.variant_id === item.focused_variant?.id
  }) ?? null

const openComparison = (
  router: ReturnType<typeof useRouter>,
  left: WatchlistItem,
  right: WatchlistItem
) => {
  router.push({
    pathname: '/compare',
    params: {
      slug_a: left.phone_slug,
      slug_b: right.phone_slug,
      ...(left.focused_variant?.id ? { left_variant_id: String(left.focused_variant.id) } : {}),
      ...(right.focused_variant?.id ? { right_variant_id: String(right.focused_variant.id) } : {}),
    },
  })
}

const DecisionPanel = ({
  item,
  alert,
  onCompare,
}: {
  item: WatchlistItem | null
  alert: PriceAlert
  onCompare?: () => void
}) => {
  const router = useRouter()
  const plan = getActiveAlertDecisionPlan(item, alert)

  const runAction = () => {
    if (!item || plan.action === 'watchlist') {
      router.push('/saved')
      return
    }

    if (plan.action === 'used') {
      router.push({ pathname: '/used/[slug]', params: { slug: item.phone_slug } })
      return
    }

    if (plan.action === 'compare') {
      onCompare?.()
      return
    }

    router.push({ pathname: '/buy-now-or-wait/[slug]', params: { slug: item.phone_slug } })
  }

  return (
    <View
      style={{
        borderRadius: theme.radii.lg,
        borderWidth: 1,
        borderColor: 'rgba(20, 184, 166, 0.22)',
        backgroundColor: theme.colors.accentSubtle,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
      }}
    >
      <Text
        style={{
          color: theme.colors.accentBrand,
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        }}
      >
        {plan.eyebrow}
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900', lineHeight: 20 }}>
        {plan.title}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {plan.message}
      </Text>
      <AppButton variant="secondary" onPress={runAction}>
        {plan.action === 'compare' && !onCompare ? 'Open watchlist' : plan.actionLabel}
      </AppButton>
    </View>
  )
}

const AlertCard = ({
  alert,
  item,
  compareTarget,
  onRemove,
  removing,
}: {
  alert: PriceAlert
  item: WatchlistItem | null
  compareTarget: WatchlistItem | null
  onRemove: () => void
  removing: boolean
}) => {
  const router = useRouter()
  const currentPrice = alert.current_price_ngn ?? item?.current_best_price_ngn ?? null
  const targetGap =
    typeof currentPrice === 'number' ? Math.max(0, currentPrice - alert.target_price) : null
  const targetReached = typeof currentPrice === 'number' && currentPrice <= alert.target_price
  const variantLabel =
    alert.variant_label?.trim() || (item ? getWatchFocusedVariantLabel(item) : null)
  const phoneSlug = alert.phone_slug ?? item?.phone_slug ?? null

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          <InlinePill
            label={targetReached ? 'Target reached' : 'Watching target'}
            tone={targetReached ? 'accent' : 'muted'}
          />
          {variantLabel ? <InlinePill label={variantLabel} tone="accent" /> : null}
          {item && isWatchItemRecentlyCheaper(item) ? (
            <InlinePill label="Recently cheaper" tone="accent" />
          ) : null}
          {alert.nearby_deals_enabled ? (
            <InlinePill label="Smart Nearby on" tone="accent" />
          ) : null}
          {alert.marketplace_alerts_enabled || alert.store === 'jiji' ? (
            <InlinePill label="Jiji opt-in" tone="muted" />
          ) : null}
        </View>
        <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '900', lineHeight: 24 }}>
          {alert.phone_name ?? item?.phone_name ?? `Phone #${alert.phone_id}`}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          Alert when price drops below{' '}
          <Text style={{ color: theme.colors.accentBrand, fontWeight: '900' }}>
            {formatFullNaira(alert.target_price)}
          </Text>
          {alert.store
            ? ` on ${STORE_LABELS[alert.store] ?? alert.store}`
            : ' on any trusted store'}
          .
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <SummaryTile label="Current" value={formatCompactNaira(currentPrice)} />
        <SummaryTile label="Target" value={formatCompactNaira(alert.target_price)} />
        <SummaryTile label="Gap" value={formatCompactNaira(targetGap)} />
      </View>
      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
        Current {formatFullNaira(currentPrice)}. Target {formatFullNaira(alert.target_price)}.
        {targetGap ? ` Still ${formatFullNaira(targetGap)} away.` : ' Target is in range or price is unavailable.'}
      </Text>

      <DecisionPanel
        item={item}
        alert={alert}
        onCompare={
          item && compareTarget ? () => openComparison(router, item, compareTarget) : undefined
        }
      />

      <View style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant="secondary"
              disabled={!phoneSlug}
              onPress={() => {
                if (!phoneSlug) return
                router.push({ pathname: '/phones/[slug]', params: { slug: phoneSlug } })
              }}
            >
              View phone
            </AppButton>
          </View>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant="ghost"
              disabled={!phoneSlug}
              onPress={() => {
                if (!phoneSlug) return
                router.push({ pathname: '/buy-now-or-wait/[slug]', params: { slug: phoneSlug } })
              }}
            >
              Buy/wait
            </AppButton>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant="ghost"
              disabled={!item || !compareTarget}
              onPress={() => {
                if (!item || !compareTarget) return
                openComparison(router, item, compareTarget)
              }}
            >
              Compare
            </AppButton>
          </View>
          <View style={{ flex: 1 }}>
            <AppButton fullWidth variant="ghost" onPress={onRemove} disabled={removing}>
              {removing ? 'Removing...' : 'Remove'}
            </AppButton>
          </View>
        </View>
      </View>
    </SurfaceCard>
  )
}

const SuggestedAlertCard = ({
  item,
  compareTarget,
}: {
  item: WatchlistItem
  compareTarget: WatchlistItem | null
}) => {
  const router = useRouter()
  const variantLabel = getWatchFocusedVariantLabel(item)
  const targetPrice =
    typeof item.current_best_price_ngn === 'number'
      ? Math.max(10_000, Math.floor(item.current_best_price_ngn * 0.94))
      : null

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={{ gap: 4 }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 12,
            fontWeight: '900',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          Smart next alert
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900', lineHeight: 23 }}>
          {item.phone_name}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          This phone is saved but still uncovered. Adding an alert is the cleanest way to make the watchlist actually useful.
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        <InlinePill label={item.brand_name} tone="muted" />
        {variantLabel ? <InlinePill label={variantLabel} tone="accent" /> : null}
        <InlinePill label="Watching only" tone="muted" />
        <InlinePill label={`Tracked from ${formatCompactNaira(item.current_best_price_ngn)}`} tone="muted" />
        {targetPrice ? <InlinePill label={`Try ${formatCompactNaira(targetPrice)}`} tone="accent" /> : null}
      </View>

      <DecisionPanel item={item} alert={{
        id: -item.phone_id,
        phone_id: item.phone_id,
        phone_name: item.phone_name,
        phone_slug: item.phone_slug,
        variant_id: item.focused_variant?.id ?? null,
        variant_label: variantLabel,
        email: '',
        target_price: targetPrice ?? item.current_best_price_ngn ?? 0,
        store: null,
        is_active: true,
        triggered_at: null,
        created_at: item.saved_at,
        current_price_ngn: item.current_best_price_ngn,
        current_price_fresh_at: item.freshest_price_at,
      }} />

      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <PriceAlertSheet
            phoneId={item.phone_id}
            phoneName={item.phone_name}
            variantId={item.focused_variant?.id}
            variantLabel={variantLabel}
            lowestPrice={item.current_best_price_ngn}
            redirectTo="/alerts"
            buttonLabel="Set alert"
            buttonVariant="secondary"
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            fullWidth
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/buy-now-or-wait/[slug]', params: { slug: item.phone_slug } })
            }
          >
            Buy/wait
          </AppButton>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <AppButton
            fullWidth
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/used/[slug]', params: { slug: item.phone_slug } })
            }
          >
            Used guide
          </AppButton>
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            fullWidth
            variant="ghost"
            disabled={!compareTarget}
            onPress={() => {
              if (!compareTarget) return
              openComparison(router, item, compareTarget)
            }}
          >
            Compare finalists
          </AppButton>
        </View>
      </View>
    </SurfaceCard>
  )
}

export const AlertsScreen = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const [screenError, setScreenError] = useState<string | null>(null)
  const [screenErrorAt, setScreenErrorAt] = useState<number | null>(null)
  const isLoggedIn = Boolean(user?.email)
  const capabilityCopy = getMobileCapabilityCopy('authenticated_alerts', isLoggedIn)
  const alertsQueryKey = myPriceAlertsQueryKey(user?.id)
  const watchQueryKey = watchlistQueryKey(user?.id)

  const alertsQuery = useQuery({
    queryKey: alertsQueryKey,
    queryFn: getMyPriceAlerts,
    enabled: Boolean(user?.id),
  })

  const watchlistQuery = useQuery({
    queryKey: watchQueryKey,
    queryFn: getMyWatchlist,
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
      queryClient.setQueryData<PriceAlert[]>(alertsQueryKey, context?.previousAlerts ?? [])
      setScreenError((error as Error).message)
      setScreenErrorAt(Date.now())
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: alertsQueryKey })
      void queryClient.invalidateQueries({ queryKey: watchQueryKey })
    },
  })

  const alerts = alertsQuery.data ?? []
  const watchItems = watchlistQuery.data?.items ?? []
  const activeAlerts = alerts.filter((alert) => alert.is_active)
  const compareSuggestions = useMemo(
    () => getWatchlistCompareSuggestions(watchItems),
    [watchItems]
  )
  const suggestedAlertItems = useMemo(
    () =>
      watchItems
        .filter((item) => getRelevantAlertsForWatchItem(item, activeAlerts).length === 0)
        .sort((a, b) => {
          const dropA = a.recent_drop_amount_ngn ?? 0
          const dropB = b.recent_drop_amount_ngn ?? 0
          if (dropA !== dropB) return dropB - dropA

          return (a.current_best_price_ngn ?? Number.MAX_SAFE_INTEGER) -
            (b.current_best_price_ngn ?? Number.MAX_SAFE_INTEGER)
        })
        .slice(0, 3),
    [activeAlerts, watchItems]
  )
  const unprotectedCount =
    watchlistQuery.data?.summary.unprotected_count ?? suggestedAlertItems.length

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
      eyebrow="Alert layer"
      title="Price alerts"
      subtitle={
        isLoggedIn
          ? 'Free alerts watch exact trusted-store targets. Alert Pro costs N500 / 30 days and adds Smart Nearby matches plus optional Jiji leads.'
          : 'Sign in to create account-owned price alerts.'
      }
    >
      {!isLoggedIn ? (
        <AccountSummaryCard
          eyebrow={capabilityCopy.eyebrow}
          title={capabilityCopy.title}
          message={capabilityCopy.message}
          highlights={['1 exact trusted alert', 'Trusted stores only', 'Alert Pro unlocks Jiji']}
          footnote="Alerts stay tied to your Decide account instead of raw email entry."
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
          eyebrow="Alert layer"
          title={`${activeAlerts.length} active alert${activeAlerts.length === 1 ? '' : 's'}`}
          message="Your alert list reads together with Watchlist. Alert Pro adds Smart Nearby buying intent and opt-in Jiji leads."
          footnote={`Alert emails go to ${user?.email}.`}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            <SummaryTile label="Active alerts" value={activeAlerts.length} />
            <SummaryTile label="Watchlist" value={watchItems.length} />
            <SummaryTile label="Unprotected" value={unprotectedCount} />
            <SummaryTile label="Alert Pro" value="N500 / 30d" />
          </View>
          <AlertPlanStatusCard compact />
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <View style={{ flex: 1 }}>
              <AppButton fullWidth variant="secondary" onPress={() => router.push('/saved')}>
                Open watchlist
              </AppButton>
            </View>
            <View style={{ flex: 1 }}>
              <AppButton fullWidth variant="ghost" onPress={() => router.push('/phones')}>
                Browse phones
              </AppButton>
            </View>
          </View>
        </AccountSummaryCard>
      )}

      {screenError ? (
        <ErrorState align="start" title="Alert action failed" message={screenError} />
      ) : null}

      {!isLoggedIn ? (
        <EmptyState
          title="Sign in to manage alerts"
          message="Decide protects alert ownership through your account instead of raw email lookup."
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
      ) : alertsQuery.isLoading || watchlistQuery.isLoading ? (
        <LoadingState
          title="Loading alerts..."
          message="Pulling active alerts, watchlist coverage, and current target context."
        />
      ) : alertsQuery.isError && activeAlerts.length === 0 ? (
        <ErrorState
          title="Could not load alerts"
          message={(alertsQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => {
                void alertsQuery.refetch()
                void watchlistQuery.refetch()
              },
            },
          ]}
        />
      ) : activeAlerts.length === 0 ? (
        <EmptyState
          eyebrow="No alerts yet"
          title="No active price alerts yet"
          message="Browse phones or open Watchlist and set a target on the phones you are serious about."
          actions={[
            {
              label: 'Open watchlist',
              onPress: () => router.push('/saved'),
            },
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.lg }}>
          <View style={{ gap: theme.spacing.md }}>
            {activeAlerts.map((alert) => {
              const item = findWatchItemForAlert(alert, watchItems)
              const compareSuggestion = item
                ? getPrimaryCompareAction(item, compareSuggestions)
                : null
              const compareTarget =
                item && compareSuggestion?.left.phone_id === item.phone_id
                  ? compareSuggestion.right
                  : compareSuggestion?.left ?? null

              return (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  item={item}
                  compareTarget={compareTarget}
                  removing={deleteMutation.isPending && deleteMutation.variables === alert.id}
                  onRemove={() => deleteMutation.mutate(alert.id)}
                />
              )
            })}
          </View>

          {suggestedAlertItems.length > 0 ? (
            <View style={{ gap: theme.spacing.md }}>
              <View style={{ gap: 4 }}>
                <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
                  Smart next alerts
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  Watchlist phones still missing protection. These are the saved phones where an alert would add the most value next, especially if the price has already started moving.
                </Text>
              </View>
              {suggestedAlertItems.map((item) => {
                const compareSuggestion = getPrimaryCompareAction(item, compareSuggestions)
                const compareTarget =
                  compareSuggestion?.left.phone_id === item.phone_id
                    ? compareSuggestion.right
                    : compareSuggestion?.left ?? null

                return (
                  <SuggestedAlertCard
                    key={item.saved_entry_id}
                    item={item}
                    compareTarget={compareTarget}
                  />
                )
              })}
            </View>
          ) : null}
        </View>
      )}
    </AppScreen>
  )
}
