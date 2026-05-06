import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { getMyWatchlist, removeSavedPhoneFromAccount, watchlistQueryKey } from '@/api/saved'
import { AccountSummaryCard } from '@/components/account/AccountSummaryCard'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { STORE_LABELS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { AlertPlanStatusCard } from '@/features/alerts/components/AlertPlanStatusCard'
import { PriceAlertSheet } from '@/features/phones/components/PriceAlertSheet'
import { useAuthStore } from '@/store/auth-store'
import { WatchlistItem, WatchlistResponse } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

import {
  WatchCompareSuggestion,
  buildWatchNote,
  getPrimaryCompareAction,
  getWatchDecisionPlan,
  getWatchFocusedVariantLabel,
  getWatchlistCompareSuggestions,
  isWatchItemRecentlyCheaper,
  recomputeWatchlistSummary,
} from '../utils/watchDecision'

const formatDate = (value: string | null) => {
  if (!value) return 'Not tracked yet'

  return new Date(value).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
  })
}

const SummaryTile = ({ label, value }: { label: string; value: number | string }) => (
  <View
    style={{
      flex: 1,
      minWidth: 128,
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

const SignalPill = ({ label, value }: { label: string; value: string }) => (
  <View
    style={{
      flex: 1,
      minWidth: 92,
      borderRadius: theme.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      backgroundColor: theme.colors.surfaceHigh,
      padding: theme.spacing.sm,
      gap: 3,
    }}
  >
    <Text style={{ color: theme.colors.inkMuted, fontSize: 10, fontWeight: '800' }}>
      {label}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 12, fontWeight: '800' }}>
      {value}
    </Text>
  </View>
)

const WatchDecisionPanel = ({
  item,
  onCompare,
}: {
  item: WatchlistItem
  onCompare?: () => void
}) => {
  const router = useRouter()
  const plan = getWatchDecisionPlan(item)

  const runAction = () => {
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
        {plan.action === 'compare' && !onCompare ? 'Browse compare' : plan.actionLabel}
      </AppButton>
    </View>
  )
}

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

const CompareSuggestionCard = ({ suggestion }: { suggestion: WatchCompareSuggestion }) => {
  const router = useRouter()
  const leftVariant = getWatchFocusedVariantLabel(suggestion.left)
  const rightVariant = getWatchFocusedVariantLabel(suggestion.right)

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
          Strong head-to-head
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900', lineHeight: 23 }}>
          {suggestion.left.phone_name} vs {suggestion.right.phone_name}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {suggestion.reason}
        </Text>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        {[suggestion.left, suggestion.right].map((item, index) => (
          <View
            key={item.saved_entry_id}
            style={{
              borderRadius: theme.radii.lg,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surfaceHigh,
              padding: theme.spacing.md,
              gap: 4,
            }}
          >
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11, fontWeight: '900' }}>
              {item.brand_name}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900' }}>
              {item.phone_name}
            </Text>
            <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '900' }}>
              {index === 0 ? leftVariant : rightVariant}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
              {formatCompactNaira(item.current_best_price_ngn)}
            </Text>
          </View>
        ))}
      </View>

      <AppButton
        variant="secondary"
        onPress={() => openComparison(router, suggestion.left, suggestion.right)}
      >
        Open comparison
      </AppButton>
    </SurfaceCard>
  )
}

const WatchlistCard = ({
  item,
  compareSuggestion,
  onRemove,
  removing,
}: {
  item: WatchlistItem
  compareSuggestion: WatchCompareSuggestion | null
  onRemove: () => void
  removing: boolean
}) => {
  const router = useRouter()
  const variantLabel = getWatchFocusedVariantLabel(item)
  const compareTarget =
    compareSuggestion?.left.phone_id === item.phone_id
      ? compareSuggestion.right
      : compareSuggestion?.right
  const hasAlert = item.alerts.active_alert_count > 0
  const recentlyCheaper = isWatchItemRecentlyCheaper(item)

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <Pressable
        onPress={() =>
          router.push({ pathname: '/phones/[slug]', params: { slug: item.phone_slug } })
        }
        style={({ pressed }) => ({ opacity: pressed ? 0.94 : 1 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <PhoneThumbnail imageUrl={item.image_url} name={item.phone_name} size={74} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 11,
                fontWeight: '900',
                letterSpacing: 0.8,
                textTransform: 'uppercase',
              }}
            >
              {item.brand_name}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900', lineHeight: 23 }}>
              {item.phone_name}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
              {variantLabel ? <InlinePill label={variantLabel} tone="accent" /> : null}
              <InlinePill
                label={hasAlert ? `${item.alerts.active_alert_count} active alert` : 'No active alert'}
                tone={hasAlert ? 'accent' : 'muted'}
              />
              {recentlyCheaper ? <InlinePill label="Recently cheaper" tone="accent" /> : null}
            </View>
          </View>
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <SummaryTile label="Best tracked" value={formatCompactNaira(item.current_best_price_ngn)} />
        <SummaryTile label="Updated" value={formatDate(item.freshest_price_at)} />
      </View>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        Best tracked price is {formatFullNaira(item.current_best_price_ngn)}.
        {item.freshest_price_at ? ` Latest store check: ${formatDate(item.freshest_price_at)}.` : ''}
        {recentlyCheaper
          ? ` Recent drop: ${formatFullNaira(item.recent_drop_amount_ngn)}${item.recent_drop_store ? ` on ${STORE_LABELS[item.recent_drop_store]}` : ''}.`
          : ''}
      </Text>

      <View style={{ gap: theme.spacing.xs }}>
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '900' }}>
          Watch status
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {buildWatchNote(item)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <SignalPill label="Support" value={item.ownership.support_outlook} />
        <SignalPill label="Repair" value={item.ownership.repair_outlook} />
        <SignalPill label="Resale" value={item.ownership.resale_outlook} />
      </View>

      <WatchDecisionPanel
        item={item}
        onCompare={
          compareTarget ? () => openComparison(router, item, compareTarget) : undefined
        }
      />

      <View style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/phones/[slug]', params: { slug: item.phone_slug } })
              }
            >
              View phone
            </AppButton>
          </View>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant="ghost"
              onPress={() =>
                router.push({
                  pathname: '/buy-now-or-wait/[slug]',
                  params: { slug: item.phone_slug },
                })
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
            {hasAlert ? (
              <AppButton fullWidth variant="ghost" onPress={() => router.push('/alerts')}>
                Manage alerts
              </AppButton>
            ) : (
              <PriceAlertSheet
                phoneId={item.phone_id}
                phoneName={item.phone_name}
                variantId={item.focused_variant?.id}
                variantLabel={variantLabel}
                lowestPrice={item.current_best_price_ngn}
                redirectTo="/saved"
                buttonLabel="Set alert"
                buttonVariant="ghost"
              />
            )}
          </View>
        </View>

        {compareTarget ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppButton
              fullWidth
              variant="secondary"
              onPress={() => openComparison(router, item, compareTarget)}
            >
              Compare finalists
            </AppButton>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
              Compare starts from {variantLabel ?? item.phone_name} vs{' '}
              {getWatchFocusedVariantLabel(compareTarget) ?? compareTarget.phone_name}.
            </Text>
          </View>
        ) : null}

        <AppButton fullWidth variant="ghost" onPress={onRemove} disabled={removing}>
          {removing ? 'Removing...' : 'Remove from watchlist'}
        </AppButton>
      </View>
    </SurfaceCard>
  )
}

export const SavedScreen = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const [screenError, setScreenError] = useState<string | null>(null)
  const [screenErrorAt, setScreenErrorAt] = useState<number | null>(null)
  const capabilityCopy = getMobileCapabilityCopy('saved_sync', Boolean(user))
  const watchQueryKey = watchlistQueryKey(user?.id)

  const watchlistQuery = useQuery({
    queryKey: watchQueryKey,
    queryFn: getMyWatchlist,
    enabled: Boolean(user),
  })

  const removeMutation = useMutation({
    mutationFn: (phoneId: number) => removeSavedPhoneFromAccount(phoneId),
    onMutate: async (phoneId: number) => {
      setScreenError(null)
      setScreenErrorAt(null)
      await queryClient.cancelQueries({ queryKey: watchQueryKey })
      const previousWatchlist = queryClient.getQueryData<WatchlistResponse>(watchQueryKey)

      if (previousWatchlist) {
        const nextItems = previousWatchlist.items.filter((item) => item.phone_id !== phoneId)
        queryClient.setQueryData<WatchlistResponse>(
          watchQueryKey,
          recomputeWatchlistSummary(nextItems, previousWatchlist.generated_at)
        )
      }

      return { previousWatchlist }
    },
    onSuccess: () => {
      setScreenError(null)
      setScreenErrorAt(null)
    },
    onError: (error, _phoneId, context) => {
      if (context?.previousWatchlist) {
        queryClient.setQueryData<WatchlistResponse>(watchQueryKey, context.previousWatchlist)
      }
      setScreenError((error as Error).message)
      setScreenErrorAt(Date.now())
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: watchQueryKey })
    },
  })

  const watchlist = watchlistQuery.data
  const items = watchlist?.items ?? []
  const hasItems = items.length > 0
  const compareSuggestions = useMemo(() => getWatchlistCompareSuggestions(items), [items])

  useEffect(() => {
    if (
      screenError &&
      screenErrorAt &&
      !removeMutation.isPending &&
      watchlistQuery.isSuccess &&
      !watchlistQuery.isError &&
      watchlistQuery.dataUpdatedAt > screenErrorAt
    ) {
      setScreenError(null)
      setScreenErrorAt(null)
    }
  }, [
    removeMutation.isPending,
    screenError,
    screenErrorAt,
    watchlistQuery.dataUpdatedAt,
    watchlistQuery.isError,
    watchlistQuery.isSuccess,
  ])

  return (
    <AppScreen
      eyebrow="Retention hub"
      title="Your watchlist"
      subtitle={
        user
          ? 'Saved phones, alert coverage, and recent market movement now live in one place.'
          : 'Sign in when you want saved phones and price alerts to follow your Decide account.'
      }
    >
      {screenError ? (
        <ErrorState
          eyebrow="Watchlist"
          title="Could not update your watchlist"
          message={screenError}
          align="start"
        />
      ) : null}

      {!user ? (
        <>
          <EmptyState
            eyebrow={capabilityCopy.eyebrow}
            title={capabilityCopy.title}
            message={capabilityCopy.message}
            actions={[
              {
                label: 'Log in',
                onPress: () => router.push('/login?redirectTo=%2Fsaved'),
              },
              {
                label: 'Create account',
                onPress: () => router.push('/register?redirectTo=%2Fsaved'),
                variant: 'secondary',
              },
            ]}
          />

          <AccountSummaryCard
            eyebrow="Guest mode still works"
            title="Explore first, then keep the serious phones"
            message="Browse, compare, analyze, and use the AI agent normally. Watchlist becomes useful once you want saved phones, alerts, and movement tied to your account."
            highlights={['Browse phones', 'Compare options', 'Use Analyze', 'Open AI agent']}
          >
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="secondary" onPress={() => router.push('/phones')}>
                  Browse phones
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="ghost" onPress={() => router.push('/assistant')}>
                  Open Assistant
                </AppButton>
              </View>
            </View>
          </AccountSummaryCard>
        </>
      ) : watchlistQuery.isLoading ? (
        <LoadingState
          eyebrow="Watchlist"
          title="Loading your watchlist..."
          message="Pulling saved phones, alert coverage, and price movement tied to your Decide account."
          align="start"
        />
      ) : watchlistQuery.isError && !hasItems ? (
        <ErrorState
          eyebrow="Watchlist"
          title="Could not load your watchlist"
          message={(watchlistQuery.error as Error).message}
          align="start"
          actions={[
            {
              label: 'Try again',
              onPress: () => void watchlistQuery.refetch(),
            },
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      ) : !hasItems ? (
        <EmptyState
          eyebrow="Watchlist"
          title="Your watchlist is empty"
          message="Save phones from Browse or Detail, then come back here to track alerts, price movement, and smart next steps."
          align="start"
          actions={[
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
            },
            {
              label: "Open today's shortlist",
              onPress: () => router.push('/deals/today'),
              variant: 'ghost',
            },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.lg }}>
          <AccountSummaryCard
            eyebrow="Retention hub"
            title="Your watchlist"
            message="Saved phones, alert coverage, and recent market movement now live in one place. This is where Decide helps you come back without restarting from zero."
            footnote={`Signed in as ${user.email}.`}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
              <SummaryTile label="Saved" value={watchlist?.summary.saved_count ?? items.length} />
              <SummaryTile label="Alert covered" value={watchlist?.summary.alert_covered_count ?? 0} />
              <SummaryTile label="Cheaper" value={watchlist?.summary.recently_cheaper_count ?? 0} />
              <SummaryTile label="Unprotected" value={watchlist?.summary.unprotected_count ?? 0} />
            </View>
            <AlertPlanStatusCard compact />
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="secondary" onPress={() => router.push('/phones')}>
                  Browse phones
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="ghost" onPress={() => router.push('/alerts')}>
                  Manage alerts
                </AppButton>
              </View>
            </View>
          </AccountSummaryCard>

          {compareSuggestions.length > 0 ? (
            <View style={{ gap: theme.spacing.md }}>
              <View style={{ gap: 4 }}>
                <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
                  Strong head-to-heads from your watchlist
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  These pairs are close enough in price or stage to compare before you act.
                </Text>
              </View>
              {compareSuggestions.map((suggestion) => (
                <CompareSuggestionCard
                  key={`${suggestion.left.phone_id}-${suggestion.right.phone_id}`}
                  suggestion={suggestion}
                />
              ))}
            </View>
          ) : null}

          <View style={{ gap: theme.spacing.md }}>
            {items.map((item) => (
              <WatchlistCard
                key={item.saved_entry_id}
                item={item}
                compareSuggestion={getPrimaryCompareAction(item, compareSuggestions)}
                removing={removeMutation.isPending && removeMutation.variables === item.phone_id}
                onRemove={() => removeMutation.mutate(item.phone_id)}
              />
            ))}
          </View>
        </View>
      )}
    </AppScreen>
  )
}
