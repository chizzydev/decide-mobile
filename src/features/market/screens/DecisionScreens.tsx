import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'

import { getBuyNowWait, getStillWorthIt } from '@/api/editorial'
import { getPhonePriceHistory } from '@/api/market'
import { getPhoneBySlug } from '@/api/phones'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { MustCheckPanel } from '@/components/phone/MustCheckPanel'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import {
  BuyNowWaitResponse,
  EditorialTone,
  PhoneDetail,
  PhonePriceHistoryResponse,
  StillWorthItResponse,
  StorePriceHistorySeries,
} from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import {
  buildUsedPhoneRiskIndicators,
  usedRiskToneLabel,
  UsedPhoneRiskIndicator,
} from '@/utils/usedPhoneRisk'

const toneStyle: Record<EditorialTone, { borderColor: string; backgroundColor: string; textColor: string }> = {
  positive: {
    borderColor: '#99F6E4',
    backgroundColor: theme.colors.accentSubtle,
    textColor: theme.colors.accentBrand,
  },
  neutral: {
    borderColor: theme.colors.stroke,
    backgroundColor: theme.colors.surfaceHigh,
    textColor: theme.colors.ink,
  },
  warning: {
    borderColor: '#FDE68A',
    backgroundColor: theme.colors.warningSubtle,
    textColor: theme.colors.warning,
  },
  negative: {
    borderColor: '#FECACA',
    backgroundColor: theme.colors.errorSubtle,
    textColor: theme.colors.error,
  },
}

const getSlug = () => {
  const params = useLocalSearchParams<{ slug: string }>()
  return Array.isArray(params.slug) ? params.slug[0] : params.slug
}

const labelize = (value: string) => value.replace(/_/g, ' ')

const pushSlugRoute = (
  router: ReturnType<typeof useRouter>,
  pathname: string,
  slug: string
) => {
  router.push({ pathname, params: { slug } } as never)
}

const formatDateAgo = (value: string | null) => {
  if (!value) return 'No tracked update'

  const date = new Date(value)
  const diffMinutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000))

  if (diffMinutes < 1) return 'Updated just now'
  if (diffMinutes < 60) return `Updated ${diffMinutes} min ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `Updated ${diffHours} hr${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.floor(diffHours / 24)
  return `Updated ${diffDays} day${diffDays === 1 ? '' : 's'} ago`
}

const BackLink = () => {
  const router = useRouter()
  return (
    <Pressable onPress={() => router.back()}>
      <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '800' }}>
        Back
      </Text>
    </Pressable>
  )
}

const StatCard = ({ label, value }: { label: string; value: string }) => (
  <SurfaceCard style={{ flex: 1, minWidth: 135, gap: 4, backgroundColor: theme.colors.surfaceHigh }}>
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
    <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900', textTransform: 'capitalize' }}>
      {value}
    </Text>
  </SurfaceCard>
)

const BulletList = ({ title, items }: { title: string; items: string[] }) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>{title}</Text>
    {items.length > 0 ? (
      items.map((item) => (
        <Text key={item} style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
          {'\u2022'} {item}
        </Text>
      ))
    ) : (
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
        Decide has no extra notes for this section yet.
      </Text>
    )}
  </SurfaceCard>
)

const usedRiskColors = (tone: UsedPhoneRiskIndicator['tone']) => {
  if (tone === 'danger') {
    return { borderColor: '#FECACA', backgroundColor: '#FEF2F2', textColor: theme.colors.error }
  }
  if (tone === 'caution') {
    return { borderColor: '#FDE68A', backgroundColor: theme.colors.warningSubtle, textColor: theme.colors.warning }
  }
  if (tone === 'safer') {
    return { borderColor: '#99F6E4', backgroundColor: theme.colors.accentSubtle, textColor: theme.colors.accentBrand }
  }
  return { borderColor: theme.colors.stroke, backgroundColor: theme.colors.surfaceHigh, textColor: theme.colors.inkMuted }
}

const UsedRiskPanel = ({
  title,
  items,
}: {
  title: string
  items: UsedPhoneRiskIndicator[]
}) => (
  <SurfaceCard style={{ gap: theme.spacing.md, borderColor: '#FDE68A', backgroundColor: '#FFFBEB' }}>
    <View style={{ gap: 4 }}>
      <Text
        style={{
          color: '#B45309',
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        }}
      >
        Scam and risk signals
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
        {title}
      </Text>
    </View>
    <View style={{ gap: theme.spacing.sm }}>
      {items.map((item) => {
        const colors = usedRiskColors(item.tone)

        return (
          <SurfaceCard
            key={`${item.title}-${item.tone}`}
            style={{
              gap: 5,
              borderColor: colors.borderColor,
              backgroundColor: colors.backgroundColor,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: theme.spacing.sm,
              }}
            >
              <Text style={{ flex: 1, color: theme.colors.ink, fontSize: 14, fontWeight: '900' }}>
                {item.title}
              </Text>
              <Text
                style={{
                  color: colors.textColor,
                  fontSize: 10,
                  fontWeight: '900',
                  letterSpacing: 0.5,
                  textTransform: 'uppercase',
                }}
              >
                {usedRiskToneLabel(item.tone)}
              </Text>
            </View>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              {item.detail}
            </Text>
          </SurfaceCard>
        )
      })}
    </View>
  </SurfaceCard>
)

const DecisionHero = ({
  eyebrow,
  data,
}: {
  eyebrow: string
  data: BuyNowWaitResponse | StillWorthItResponse
}) => {
  const style = toneStyle[data.verdict.tone]
  return (
    <SurfaceCard style={{ gap: theme.spacing.md, borderColor: style.borderColor, backgroundColor: style.backgroundColor }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.md, alignItems: 'center' }}>
        <PhoneThumbnail imageUrl={data.phone.image_url} name={data.phone.name} size={74} />
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text
            style={{
              color: style.textColor,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 23, lineHeight: 29, fontWeight: '900' }}>
            {data.verdict.headline}
          </Text>
          <InlinePill label={labelize(data.verdict.label)} tone={data.verdict.tone === 'positive' ? 'accent' : 'muted'} />
        </View>
      </View>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
        {data.verdict.summary}
      </Text>
    </SurfaceCard>
  )
}

const DecisionActions = ({ slug }: { slug: string }) => {
  const router = useRouter()
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>
        Next Decide move
      </Text>
      <View style={{ gap: theme.spacing.sm }}>
        <AppButton fullWidth variant="secondary" onPress={() => router.push(`/phones/${slug}`)}>
          View phone detail
        </AppButton>
        <AppButton fullWidth variant="ghost" onPress={() => pushSlugRoute(router, '/price-history/[slug]', slug)}>
          Open price history
        </AppButton>
        <AppButton fullWidth variant="ghost" onPress={() => router.push('/compare')}>
          Compare phones
        </AppButton>
      </View>
    </SurfaceCard>
  )
}

export const BuyNowOrWaitScreen = () => {
  const slug = getSlug()
  const query = useQuery({
    queryKey: ['buy-now-or-wait', slug],
    queryFn: () => getBuyNowWait(slug!),
    enabled: Boolean(slug),
  })

  return (
    <DecisionVerdictScreen
      slug={slug}
      query={query}
      eyebrow="Buy now or wait"
      title="Buy now or wait"
      subtitle="A timing verdict using Nigerian tracked prices, recent movement, support runway, and ownership risk."
      primaryStats={(data) => [
        ['Best current', formatCompactNaira(data.price_signal.current_best_price_ngn)],
        ['Price position', labelize(data.price_signal.price_position)],
        ['Support outlook', data.longevity_signal.support_outlook],
        ['Recent drop', data.price_signal.strongest_recent_drop_ngn ? formatCompactNaira(data.price_signal.strongest_recent_drop_ngn) : 'No change'],
      ]}
      positiveTitle="Why this timing works"
      cautionTitle="What to watch"
      footerTitle="Price read"
      footerText={(data) => data.price_signal.summary}
    />
  )
}

export const StillWorthItScreen = () => {
  const slug = getSlug()
  const query = useQuery({
    queryKey: ['still-worth-it', slug],
    queryFn: () => getStillWorthIt(slug!),
    enabled: Boolean(slug),
  })

  return (
    <DecisionVerdictScreen
      slug={slug}
      query={query}
      eyebrow="Still worth it"
      title="Still worth it"
      subtitle="A long-view verdict for age, repair reality, support runway, resale confidence, and current price context."
      primaryStats={(data) => [
        ['Best current', formatCompactNaira(data.price_signal.current_best_price_ngn)],
        ['Years old', data.longevity_signal.years_since_release == null ? 'Unknown' : String(data.longevity_signal.years_since_release)],
        ['Repair outlook', data.repair_support_signal.outlook],
        ['Resale outlook', data.resale_value_signal.outlook],
      ]}
      positiveTitle="Why it still works"
      cautionTitle="Where it is aging"
      footerTitle="Longevity read"
      footerText={(data) => data.longevity_signal.summary}
    />
  )
}

const DecisionVerdictScreen = <TData extends BuyNowWaitResponse | StillWorthItResponse>({
  slug,
  query,
  eyebrow,
  title,
  subtitle,
  primaryStats,
  positiveTitle,
  cautionTitle,
  footerTitle,
  footerText,
}: {
  slug?: string
  query: {
    data?: TData
    isLoading: boolean
    isError: boolean
    error: unknown
    refetch: () => unknown
  }
  eyebrow: string
  title: string
  subtitle: string
  primaryStats: (data: TData) => Array<[string, string]>
  positiveTitle: string
  cautionTitle: string
  footerTitle: string
  footerText: (data: TData) => string
}) => {
  const router = useRouter()

  if (!slug) {
    return (
      <AppScreen title={title} subtitle="This link is missing a phone slug.">
        <EmptyState
          title="Missing phone"
          message="Open this verdict from a phone detail page so Decide knows which phone to judge."
          actions={[{ label: 'Browse phones', onPress: () => router.push('/phones') }]}
          tone="warning"
        />
      </AppScreen>
    )
  }

  if (query.isLoading) {
    return (
      <AppScreen title={title} subtitle={subtitle}>
        <LoadingState title="Loading verdict..." message="Pulling the latest Decide read for this phone." />
      </AppScreen>
    )
  }

  if (query.isError || !query.data) {
    return (
      <AppScreen title={title} subtitle={subtitle}>
        <ErrorState
          title="Could not load this verdict"
          message={query.error instanceof Error ? query.error.message : 'Try again from the phone detail page.'}
          actions={[
            { label: 'Try again', onPress: () => void query.refetch() },
            { label: 'Phone detail', onPress: () => router.push(`/phones/${slug}`), variant: 'ghost' },
          ]}
        />
      </AppScreen>
    )
  }

  const data = query.data

  return (
    <AppScreen eyebrow={eyebrow} title={data.phone.name} subtitle={subtitle}>
      <BackLink />
      <DecisionHero eyebrow={eyebrow} data={data} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {primaryStats(data).map(([label, value]) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </View>
      <BulletList title={positiveTitle} items={data.reasons} />
      <BulletList title={cautionTitle} items={data.tradeoffs} />
      <SurfaceCard style={{ gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}
        >
          {footerTitle}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          {footerText(data)}
        </Text>
      </SurfaceCard>
      <DecisionActions slug={slug} />
    </AppScreen>
  )
}

const MiniChart = ({ series }: { series: StorePriceHistorySeries }) => {
  const points = series.points.filter((point) => point.price_ngn > 0)
  const prices = points.map((point) => point.price_ngn)
  const min = prices.length ? Math.min(...prices) : 0
  const max = prices.length ? Math.max(...prices) : 0
  const range = Math.max(1, max - min)

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900', textTransform: 'capitalize' }}>
          {series.store}
        </Text>
        <InlinePill label={formatDateAgo(series.freshest_scraped_at)} tone="muted" />
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <StatCard label="Current" value={formatCompactNaira(series.current_price_ngn)} />
        <StatCard
          label="Change"
          value={
            series.change_amount_ngn == null
              ? 'No change'
              : `${series.change_amount_ngn < 0 ? '-' : '+'}${formatCompactNaira(Math.abs(series.change_amount_ngn))}`
          }
        />
      </View>
      {points.length > 0 ? (
        <View
          style={{
            height: 130,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 4,
            paddingTop: theme.spacing.sm,
            borderTopWidth: 1,
            borderTopColor: theme.colors.stroke,
          }}
        >
          {points.slice(-24).map((point) => {
            const heightPercent = 18 + ((point.price_ngn - min) / range) * 82
            return (
              <View
                key={`${series.store}-${point.scraped_at}-${point.price_ngn}`}
                style={{
                  flex: 1,
                  minWidth: 5,
                  height: `${heightPercent}%`,
                  borderRadius: theme.radii.pill,
                  backgroundColor: point.in_stock ? theme.colors.accentBrand : theme.colors.strokeStrong,
                }}
              />
            )
          })}
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
          No historical points for this store yet.
        </Text>
      )}
      <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
        Range: {formatFullNaira(min || null)} to {formatFullNaira(max || null)}
      </Text>
    </SurfaceCard>
  )
}

export const PriceHistoryScreen = () => {
  const slug = getSlug()
  const router = useRouter()
  const query = useQuery({
    queryKey: ['price-history', slug, 90],
    queryFn: () => getPhonePriceHistory(slug!, { days: 90 }),
    enabled: Boolean(slug),
  })

  if (!slug) {
    return (
      <AppScreen title="Price history" subtitle="This link is missing a phone slug.">
        <EmptyState
          title="Missing phone"
          message="Open price history from a phone detail page."
          actions={[{ label: 'Browse phones', onPress: () => router.push('/phones') }]}
          tone="warning"
        />
      </AppScreen>
    )
  }

  if (query.isLoading) {
    return (
      <AppScreen title="Price history" subtitle="Loading tracked Nigerian store history.">
        <LoadingState title="Loading price history..." message="Checking the tracked Jumia and Slot movement." />
      </AppScreen>
    )
  }

  if (query.isError || !query.data) {
    return (
      <AppScreen title="Price history" subtitle="Tracked price movement for this phone.">
        <ErrorState
          title="Could not load price history"
          message={query.error instanceof Error ? query.error.message : 'Try again from phone detail.'}
          actions={[
            { label: 'Try again', onPress: () => void query.refetch() },
            { label: 'Phone detail', onPress: () => router.push(`/phones/${slug}`), variant: 'ghost' },
          ]}
        />
      </AppScreen>
    )
  }

  return <PriceHistoryContent history={query.data} />
}

const PriceHistoryContent = ({ history }: { history: PhonePriceHistoryResponse }) => {
  const router = useRouter()
  const variantLabel = history.selected_variant_label ?? 'Default tracked configuration'

  return (
    <AppScreen
      eyebrow="Price intelligence"
      title={history.phone_name}
      subtitle={`Tracked store price history for ${variantLabel}.`}
    >
      <BackLink />
      <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle, borderColor: '#99F6E4' }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.md, alignItems: 'center' }}>
          <PhoneThumbnail imageUrl={history.image_url} name={history.phone_name} size={74} />
          <View style={{ flex: 1, gap: theme.spacing.xs }}>
            <Text style={{ color: theme.colors.accentBrand, fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' }}>
              Last {history.days} days
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 22, lineHeight: 28, fontWeight: '900' }}>
              Price history for {variantLabel}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              This follows trusted tracked stores only. Marketplace signals like Jiji stay separate from retail price truth.
            </Text>
          </View>
        </View>
      </SurfaceCard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <StatCard label="Best current" value={formatCompactNaira(history.summary.lowest_current_price_ngn)} />
        <StatCard label="Tracked stores" value={String(history.summary.tracked_store_count)} />
        <StatCard label="Freshest update" value={formatDateAgo(history.summary.freshest_scraped_at)} />
      </View>
      {history.available_variants.length > 0 ? (
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>Tracked variants</Text>
          <View style={{ gap: theme.spacing.sm }}>
            {history.available_variants.map((variant) => (
              <View
                key={variant.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: theme.spacing.sm,
                  paddingVertical: theme.spacing.xs,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.stroke,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>{variant.label}</Text>
                  <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
                    {variant.tracked_store_count} tracked store{variant.tracked_store_count === 1 ? '' : 's'}
                  </Text>
                </View>
                <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '800' }}>
                  {formatCompactNaira(variant.current_best_price_ngn)}
                </Text>
              </View>
            ))}
          </View>
        </SurfaceCard>
      ) : null}
      {history.series.length > 0 ? (
        history.series.map((series) => <MiniChart key={series.store} series={series} />)
      ) : (
        <EmptyState
          align="start"
          eyebrow="No history yet"
          title="No tracked price movement has landed yet"
          message="This phone may have only current prices, or no trusted Jumia/Slot entries for the selected configuration."
        />
      )}
      <SurfaceCard style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>Use this trend with Decide verdicts</Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          A low-looking price still needs the buy/wait and still-worth-it checks, especially when repair support, age, or grey-market risk changes the real ownership story.
        </Text>
        <View style={{ gap: theme.spacing.sm }}>
          <AppButton fullWidth variant="secondary" onPress={() => pushSlugRoute(router, '/buy-now-or-wait/[slug]', history.phone_slug)}>
            Read buy or wait
          </AppButton>
          <AppButton fullWidth variant="ghost" onPress={() => pushSlugRoute(router, '/still-worth-it/[slug]', history.phone_slug)}>
            Check still worth it
          </AppButton>
        </View>
      </SurfaceCard>
    </AppScreen>
  )
}

const usedChecks = (phone: PhoneDetail) => {
  const checks = [
    'Match the IMEI on the box, phone settings, and online IMEI check before paying.',
    'Test calls, charging, cameras, speakers, fingerprint or Face ID, and mobile data with your SIM.',
    'Ask for receipt, seller ID, and a short return window. Walk away if the seller rushes inspection.',
  ]

  if (phone.os_type === 'ios') {
    checks.push('Check iCloud/Find My status, battery health, True Tone, Face ID, and whether any parts show unknown warnings.')
  }

  if (phone.brand_name.toLowerCase().includes('google')) {
    checks.push('Confirm the exact Pixel variant and SIM support. Some imports lean eSIM-heavy and repairs are harder locally.')
  }

  if (phone.has_ip_rating) {
    checks.push('Do not assume water resistance still works on a used unit. Treat IP rating as a bonus, not protection.')
  }

  if (phone.gray_market_note) {
    checks.push(phone.gray_market_note)
  }

  return checks
}

export const UsedGuideScreen = () => {
  const slug = getSlug()
  const router = useRouter()
  const { width } = useWindowDimensions()
  const query = useQuery({
    queryKey: ['used-guide', slug],
    queryFn: () => getPhoneBySlug(slug!),
    enabled: Boolean(slug),
  })

  const isCompact = width < 390

  if (!slug) {
    return (
      <AppScreen title="Used phone guide" subtitle="This link is missing a phone slug.">
        <EmptyState
          title="Missing phone"
          message="Open the used guide from a phone detail page."
          actions={[{ label: 'Browse phones', onPress: () => router.push('/phones') }]}
          tone="warning"
        />
      </AppScreen>
    )
  }

  if (query.isLoading) {
    return (
      <AppScreen title="Used phone guide" subtitle="Loading model-specific checks.">
        <LoadingState title="Loading used-phone guide..." message="Preparing the checks that matter for this model." />
      </AppScreen>
    )
  }

  if (query.isError || !query.data) {
    return (
      <AppScreen title="Used phone guide" subtitle="Model-specific inspection checks.">
        <ErrorState
          title="Could not load used guide"
          message={query.error instanceof Error ? query.error.message : 'Try again from phone detail.'}
          actions={[
            { label: 'Try again', onPress: () => void query.refetch() },
            { label: 'Phone detail', onPress: () => router.push(`/phones/${slug}`), variant: 'ghost' },
          ]}
        />
      </AppScreen>
    )
  }

  const phone = query.data
  const checks = usedChecks(phone)

  return (
    <AppScreen
      eyebrow="Used phone guide"
      title={`Buying ${phone.name} used?`}
      subtitle="A Nigeria-first inspection path for seller risk, imported units, physical checks, and payment safety."
    >
      <BackLink />
      <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle, borderColor: '#99F6E4' }}>
        <View style={{ flexDirection: isCompact ? 'column' : 'row', gap: theme.spacing.md, alignItems: isCompact ? 'flex-start' : 'center' }}>
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={84} />
          <View style={{ flex: 1, gap: theme.spacing.xs }}>
            <Text style={{ color: theme.colors.accentBrand, fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' }}>
              Must check before you pay
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 22, lineHeight: 28, fontWeight: '900' }}>
              Inspect the exact unit, not just the model name
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
              Prices and specs only help after the seller proves the phone is clean, unlocked, and physically sound.
            </Text>
          </View>
        </View>
      </SurfaceCard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <StatCard label="Brand" value={phone.brand_name} />
        <StatCard label="Grey-market risk" value={phone.gray_market_risk} />
        <StatCard label="Local support" value={phone.local_support_quality ?? 'Unknown'} />
      </View>
      <UsedRiskPanel
        title="Used-phone scam/risk indicators"
        items={buildUsedPhoneRiskIndicators(phone)}
      />
      <BulletList title="Before meeting the seller" items={[
        'Confirm the advertised RAM/storage matches the exact variant you want.',
        'Ask for clear photos of the IMEI screen, battery health if available, ports, display edges, and any receipt.',
        'Meet somewhere public with enough time to test the phone properly.',
      ]} />
      <BulletList title="Physical checks at handover" items={checks} />
      <MustCheckPanel osType={phone.os_type} brandName={phone.brand_name} phoneName={phone.name} />
      <SurfaceCard style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>After it passes inspection</Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          Use Decide's current price and verdict pages before paying. A clean used unit still needs a sensible price against today's trusted retail context.
        </Text>
        <View style={{ gap: theme.spacing.sm }}>
          <AppButton fullWidth variant="secondary" onPress={() => router.push(`/phones/${phone.slug}`)}>
            Return to phone detail
          </AppButton>
          <AppButton fullWidth variant="ghost" onPress={() => pushSlugRoute(router, '/buy-now-or-wait/[slug]', phone.slug)}>
            Read buy or wait
          </AppButton>
        </View>
      </SurfaceCard>
    </AppScreen>
  )
}
