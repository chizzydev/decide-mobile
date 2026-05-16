import { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Linking, Text, View } from 'react-native'

import { getMarketplaceLeads, getPriceDropRadar } from '@/api/market'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { MarketplaceLeadFeed } from '@/components/market/MarketplaceLeadFeed'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import type { PriceDropRadarItem } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getDealPriceVerdict, getPriceVerdictColors } from '@/utils/priceVerdict'

const TODAY_FILTERS = { limit: 50, min_drop_ngn: 10_000 }
const RADAR_FILTERS = { limit: 50, min_drop_ngn: 5_000 }
const MARKETPLACE_LEAD_LIMIT = 50

type DealsMode = 'today' | 'radar'

const routePush = (
  router: ReturnType<typeof useRouter>,
  pathname: string,
  params?: Record<string, string>
) => {
  router.push(params ? ({ pathname, params } as never) : (pathname as never))
}

const formatRelativeTime = (value?: string | null) => {
  if (!value) return 'Waiting'

  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return 'Recently'

  const diffMinutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000))
  if (diffMinutes < 1) return 'just now'
  if (diffMinutes < 60) return `${diffMinutes} min ago`

  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} hr${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.round(diffHours / 24)
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
}

const ownershipTone = (value?: string) => {
  if (value === 'strong' || value === 'good') return 'accent'
  return 'muted'
}

const getDropPercentLabel = (deal: PriceDropRadarItem) => {
  if (deal.change_percent == null) return null
  return `${Math.abs(deal.change_percent).toFixed(1)}% lower`
}

const getVariantLabel = (deal: PriceDropRadarItem) => {
  if (deal.variant_label) return deal.variant_label
  if (deal.variant_storage_gb && deal.variant_ram_gb) {
    return `${deal.variant_storage_gb}GB / ${deal.variant_ram_gb}GB RAM`
  }
  return 'Tracked config'
}

const DealMetric = ({ label, value }: { label: string; value: string }) => (
  <SurfaceCard style={{ flex: 1, minWidth: 120, gap: 4, backgroundColor: theme.colors.surfaceHigh }}>
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      {label}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '900' }}>{value}</Text>
  </SurfaceCard>
)

const JourneyPanel = ({
  eyebrow,
  title,
  description,
  actionLabel,
  onPress,
}: {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
  onPress: () => void
}) => (
  <SurfaceCard style={{ flex: 1, minWidth: 220, gap: theme.spacing.sm }}>
    <View style={{ gap: theme.spacing.xs }}>
      <Text
        style={{
          color: theme.colors.accentBrand,
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>{title}</Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
        {description}
      </Text>
    </View>
    <AppButton variant="ghost" onPress={onPress}>
      {actionLabel}
    </AppButton>
  </SurfaceCard>
)

const DealCard = ({ deal }: { deal: PriceDropRadarItem }) => {
  const router = useRouter()
  const dropPercent = getDropPercentLabel(deal)
  const storeLabel = STORE_LABELS[deal.store] ?? deal.store
  const priceVerdict = getDealPriceVerdict(deal)
  const verdictColors = priceVerdict ? getPriceVerdictColors(priceVerdict.tone) : null

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <PhoneThumbnail imageUrl={deal.image_url} name={deal.phone_name} size={68} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
            }}
          >
            {storeLabel} tracked drop
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
            {deal.phone_name}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
            {deal.brand_name} - {getVariantLabel(deal)}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <DealMetric label="Now" value={formatFullNaira(deal.current_price_ngn)} />
        <DealMetric label="Was" value={formatFullNaira(deal.previous_price_ngn)} />
        <DealMetric label="Drop" value={formatCompactNaira(Math.abs(deal.change_amount_ngn))} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        <InlinePill label={`Updated ${formatRelativeTime(deal.scraped_at)}`} tone="accent" />
        {dropPercent ? <InlinePill label={dropPercent} tone="accent" /> : null}
        {deal.in_stock ? <InlinePill label="In stock" tone="muted" /> : null}
      </View>

      {priceVerdict && verdictColors ? (
        <SurfaceCard
          style={{
            gap: 4,
            borderColor: verdictColors.borderColor,
            backgroundColor: verdictColors.backgroundColor,
          }}
        >
          <Text
            style={{
              color: verdictColors.textColor,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.7,
              textTransform: 'uppercase',
            }}
          >
            {priceVerdict.label}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {priceVerdict.detail}
          </Text>
        </SurfaceCard>
      ) : null}

      {deal.ownership ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          <InlinePill
            label={`Support: ${deal.ownership.longevity_signal.support_outlook}`}
            tone={ownershipTone(deal.ownership.longevity_signal.support_outlook)}
          />
          <InlinePill
            label={`Repair: ${deal.ownership.repair_support_signal.outlook}`}
            tone={ownershipTone(deal.ownership.repair_support_signal.outlook)}
          />
          <InlinePill
            label={`Resale: ${deal.ownership.resale_value_signal.outlook}`}
            tone={ownershipTone(deal.ownership.resale_value_signal.outlook)}
          />
        </View>
      ) : null}

      <View style={{ gap: theme.spacing.sm }}>
        <AppButton
          fullWidth
          onPress={() => routePush(router, '/buy-now-or-wait/[slug]', { slug: deal.phone_slug })}
        >
          Read buy or wait
        </AppButton>
        <AppButton
          fullWidth
          variant="secondary"
          onPress={() => routePush(router, '/phones/[slug]', { slug: deal.phone_slug })}
        >
          View phone
        </AppButton>
        <AppButton
          fullWidth
          variant="ghost"
          onPress={() => routePush(router, '/still-worth-it/[slug]', { slug: deal.phone_slug })}
        >
          Check still worth it
        </AppButton>
        {deal.url ? (
          <AppButton fullWidth variant="ghost" onPress={() => void Linking.openURL(deal.url!)}>
            Open store
          </AppButton>
        ) : null}
      </View>
    </SurfaceCard>
  )
}

const DealsRetentionPanel = () => {
  const router = useRouter()

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
        Keep today's shortlist working after this tab
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
        The daily route is strongest when it feeds the retention loop too. Save likely finalists, protect the most price-sensitive one with an alert, and compare the survivors before you spend.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <JourneyPanel
          eyebrow="Watchlist"
          title="Save the likely finalists"
          description="When a live drop looks interesting but you are not ready to act yet, move it into Watchlist so Decide keeps the shortlist organized."
          actionLabel="Open watchlist"
          onPress={() => routePush(router, '/saved')}
        />
        <JourneyPanel
          eyebrow="Alerts"
          title="Protect the price move"
          description="Use alerts when timing is the whole point. That keeps you from checking the same moving price manually every day."
          actionLabel="Manage alerts"
          onPress={() => routePush(router, '/alerts')}
        />
        <JourneyPanel
          eyebrow="Compare"
          title="Pressure-test the finalists"
          description="Once two deal candidates start looking close, Compare is still the cleanest way to see which one actually deserves the money."
          actionLabel="Compare phones"
          onPress={() => routePush(router, '/compare')}
        />
      </View>
    </View>
  )
}

export const DealsScreen = ({ mode }: { mode: DealsMode }) => {
  const router = useRouter()
  const isToday = mode === 'today'
  const filters = isToday ? TODAY_FILTERS : RADAR_FILTERS
  const query = useQuery({
    queryKey: ['price-drop-radar', mode, filters.limit, filters.min_drop_ngn],
    queryFn: () => getPriceDropRadar(filters),
  })
  const marketplaceQuery = useQuery({
    queryKey: ['marketplace-leads', mode],
    queryFn: () => getMarketplaceLeads(MARKETPLACE_LEAD_LIMIT),
  })

  const deals = query.data?.deals ?? []
  const combinedValue = useMemo(
    () => deals.reduce((sum, deal) => sum + Math.abs(deal.change_amount_ngn), 0),
    [deals]
  )

  return (
    <AppScreen
      eyebrow={isToday ? 'Daily shortlist' : 'Live deals radar'}
      title={isToday ? "Today's strongest tracked drops" : 'Live tracked price drops'}
      subtitle={
        isToday
          ? "This is the tighter daily cut of Decide's live deals radar, using the latest tracked store refresh cycle to surface the drops most likely to matter today."
          : 'This broader radar watches tracked Nigerian store prices so you can spot current movements before deciding whether to buy, wait, or compare.'
      }
    >
      <SurfaceCard style={{ gap: theme.spacing.md, borderColor: '#CCFBF1' }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <DealMetric label={isToday ? 'Shortlist' : 'Tracked drops'} value={String(deals.length)} />
          <DealMetric label="Combined value" value={formatCompactNaira(combinedValue)} />
          <DealMetric label="Jiji leads" value={String(marketplaceQuery.data?.offers.length ?? 0)} />
          <DealMetric label="Generated" value={formatRelativeTime(query.data?.generated_at)} />
        </View>
      </SurfaceCard>

      <MarketplaceLeadFeed
        offers={marketplaceQuery.data?.offers ?? []}
        compact={isToday}
        status={
          marketplaceQuery.isError
            ? 'unavailable'
            : marketplaceQuery.isLoading
              ? 'empty'
              : marketplaceQuery.data?.offers.length
                ? 'ready'
                : 'empty'
        }
        title={isToday ? "Today's Jiji bargain leads" : 'Jiji marketplace bargain radar'}
        description="This is a separate marketplace lane. Treat each Jiji item as a lead to inspect, not a safe-to-pay signal."
      />

      {query.isLoading ? (
        <LoadingState
          align="start"
          title="Loading tracked drops..."
          message="Pulling the latest market radar from Decide before showing the shortlist."
        />
      ) : query.isError ? (
        <ErrorState
          align="start"
          title="Could not load the deals radar"
          message={(query.error as Error).message}
          actions={[{ label: 'Try again', onPress: () => void query.refetch() }]}
        />
      ) : deals.length === 0 ? (
        <EmptyState
          eyebrow={isToday ? 'Today' : 'Radar'}
          title={isToday ? "No standout drops in today's pass" : 'No tracked drops matched this pass'}
          message="The radar is still tracking live store prices. Once a stronger move lands in the latest refresh cycle, it will show up here."
          actions={[
            isToday
              ? {
                  label: 'Open full radar',
                  onPress: () => routePush(router, '/deals'),
                  variant: 'secondary',
                }
              : {
                  label: 'Browse phones',
                  onPress: () => routePush(router, '/phones'),
                  variant: 'secondary',
                },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {deals.map((deal) => (
            <DealCard
              key={`${deal.phone_slug}-${deal.variant_id ?? 'base'}-${deal.store}-${deal.scraped_at}`}
              deal={deal}
            />
          ))}
        </View>
      )}

      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <View style={{ gap: theme.spacing.xs }}>
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
            }}
          >
            How to use it
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
            Treat the shortlist as a starting point, not a blind buy signal
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            A drop can still be a bad buy if support is weak, the price is still inflated, or a better option exists nearby. That is why the verdict pages and compare flow sit right next to the deals engine.
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <AppButton onPress={() => routePush(router, '/compare')}>Start compare</AppButton>
          {isToday ? (
            <AppButton variant="secondary" onPress={() => routePush(router, '/deals')}>
              Open full radar
            </AppButton>
          ) : (
            <AppButton variant="secondary" onPress={() => routePush(router, '/deals/today')}>
              Open today's shortlist
            </AppButton>
          )}
        </View>
      </SurfaceCard>

      <DealsRetentionPanel />
    </AppScreen>
  )
}
