import { ReactNode, useMemo, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Linking, Share, Text, View, useWindowDimensions } from 'react-native'

import { comparePhones } from '@/api/compare'
import { getPhones } from '@/api/phones'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { env } from '@/config/env'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'
import type { CompareResult, CurrentPrice, PhoneDetail, PhoneSummary } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getFreshestScrapedAt, getPriceFreshness } from '@/utils/priceFreshness'

const WEB_APP_URL = env.webAppBaseUrl
const COPY_RESET_MS = 1800

const buildWebCompareUrl = (slugA: string, slugB: string) =>
  `${WEB_APP_URL.replace(/\/$/, '')}/compare/${slugA}/vs/${slugB}`

const pushSlugCompare = (
  router: ReturnType<typeof useRouter>,
  slugA: string,
  slugB: string
) => {
  router.push({ pathname: '/compare', params: { slug_a: slugA, slug_b: slugB } })
}

const parseRouteNumber = (value?: string | string[]) => {
  const raw = Array.isArray(value) ? value[0] : value
  const parsed = Number(raw)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

type FocusedCompareVariant = NonNullable<CompareResult['focused_variants']>['phone_a']

const isContextDecision = (compare: CompareResult) =>
  compare.decision_context?.mode === 'cross_os_context' ||
  (!compare.overall_winner && Boolean(compare.summary?.headline))

const getOverallWinnerName = (compare: CompareResult) => {
  if (isContextDecision(compare)) {
    return compare.summary?.headline ?? 'Context call'
  }

  if (isWinnerForPhone(compare.overall_winner, compare.phone_a, 'a')) return compare.phone_a.name
  if (isWinnerForPhone(compare.overall_winner, compare.phone_b, 'b')) return compare.phone_b.name
  if (compare.overall_winner === 'tie') return 'Very close'
  return 'No clear winner yet'
}

const isWinnerForPhone = (
  winner: string | null,
  phone: Pick<PhoneDetail, 'id' | 'slug'>,
  side: 'a' | 'b'
) => winner === side || winner === phone.slug || winner === String(phone.id)

const normalizeWinnerSide = (
  winner: string | null,
  phoneA?: Pick<PhoneDetail, 'id' | 'slug'>,
  phoneB?: Pick<PhoneDetail, 'id' | 'slug'>
) => {
  if (winner === 'tie') return 'tie'
  if (winner === 'a' || (phoneA && isWinnerForPhone(winner, phoneA, 'a'))) return 'a'
  if (winner === 'b' || (phoneB && isWinnerForPhone(winner, phoneB, 'b'))) return 'b'
  return null
}

const buildSnapshotSummary = (
  compare: CompareResult,
  cheapestA: number | null,
  cheapestB: number | null
) => {
  const contextLine = isContextDecision(compare)
    ? compare.summary?.subheadline ?? compare.decision_context?.note
    : null
  const priorityRows = compare.rows
    .filter((row) => row.is_priority_row)
    .slice(0, 3)
    .map((row) => {
      const winner =
        row.winner === 'a'
          ? compare.phone_a.name
          : row.winner === 'b'
            ? compare.phone_b.name
            : row.winner === 'tie'
              ? 'Tie'
              : 'No winner'
      return `${row.label}: ${winner}`
    })

  return [
    `${compare.phone_a.name} vs ${compare.phone_b.name}`,
    `Overall: ${getOverallWinnerName(compare)}`,
    contextLine,
    `${compare.phone_a.name}: ${formatFullNaira(cheapestA)}`,
    `${compare.phone_b.name}: ${formatFullNaira(cheapestB)}`,
    ...priorityRows,
  ].filter(Boolean).join('\n')
}

const CompareSection = ({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) => (
  <View style={{ gap: theme.spacing.sm }}>
    <View style={{ gap: 4 }}>
      <Text
        style={{
          color: theme.colors.inkMuted,
          fontSize: 12,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
    {children}
  </View>
)

const formatCompareValue = (value: string | number | boolean | null) => {
  if (value == null || value === '') return 'Not listed'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}

const winnerLabel = (winner: string | null, phoneAName?: string, phoneBName?: string) => {
  if (winner === 'a') return `${phoneAName ?? 'Phone A'} leads here`
  if (winner === 'b') return `${phoneBName ?? 'Phone B'} leads here`
  if (winner === 'tie') return 'Evenly matched here'
  return null
}

const PhoneCompareCard = ({
  title,
  name,
  brandName,
  imageUrl,
  lowestPrice,
}: {
  title: string
  name: string
  brandName: string
  imageUrl: string | null
  lowestPrice: number | null
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      {title}
    </Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <PhoneThumbnail imageUrl={imageUrl} name={name} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{brandName}</Text>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>{name}</Text>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' }}>
          Best tracked price
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
          {formatCompactNaira(lowestPrice)}
        </Text>
      </View>
    </View>
  </SurfaceCard>
)

const JourneyCard = ({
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
  <SurfaceCard style={{ flex: 1, minWidth: 220, gap: theme.spacing.xs }}>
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
    <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>
      {title}
    </Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
      {description}
    </Text>
    <AppButton fullWidth variant="ghost" onPress={onPress}>
      {actionLabel}
    </AppButton>
  </SurfaceCard>
)

const CompareHeroStat = ({ label, value }: { label: string; value: string }) => (
  <SurfaceCard style={{ flex: 1, minWidth: 120, gap: 4, backgroundColor: 'rgba(255,255,255,0.82)' }}>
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
    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '900' }}>
      {value}
    </Text>
  </SurfaceCard>
)

const getLowestPhonePrice = (phone: PhoneSummary): number | null => {
  const prices = phone.prices
    .map((price) => price.price_ngn)
    .filter((price) => Number.isFinite(price))

  return prices.length > 0 ? Math.min(...prices) : null
}

const buildCompareSuggestions = (phones: PhoneSummary[]) => {
  const grouped = new Map<'android' | 'ios', PhoneSummary[]>()

  phones.forEach((phone) => {
    grouped.set(phone.os_type, [...(grouped.get(phone.os_type) ?? []), phone])
  })

  const suggestions: Array<{ left: PhoneSummary; right: PhoneSummary }> = []

  grouped.forEach((group) => {
    const ordered = [...group].sort((left, right) => {
      const leftPrice = getLowestPhonePrice(left) ?? Number.MAX_SAFE_INTEGER
      const rightPrice = getLowestPhonePrice(right) ?? Number.MAX_SAFE_INTEGER
      return leftPrice - rightPrice
    })

    for (let index = 0; index + 1 < ordered.length && suggestions.length < 3; index += 2) {
      suggestions.push({ left: ordered[index], right: ordered[index + 1] })
    }
  })

  return suggestions.slice(0, 3)
}

const SuggestionPhoneBlock = ({ phone }: { phone: PhoneSummary }) => (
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
      {phone.brand_name}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '900' }}>
      {phone.name}
    </Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
      {formatCompactNaira(getLowestPhonePrice(phone))}
    </Text>
  </SurfaceCard>
)

const CompareSuggestionCard = ({
  left,
  right,
  onOpen,
}: {
  left: PhoneSummary
  right: PhoneSummary
  onOpen: () => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text
      style={{
        color: theme.colors.accentBrand,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
      }}
    >
      Suggested head-to-head
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
      {left.name} vs {right.name}
    </Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
      <SuggestionPhoneBlock phone={left} />
      <SuggestionPhoneBlock phone={right} />
    </View>
    <AppButton fullWidth variant="secondary" onPress={onOpen}>
      Open this comparison
    </AppButton>
  </SurfaceCard>
)

const formatDecisionCategory = (value: string) =>
  value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const CategoryWinPills = ({ title, wins }: { title: string; wins: string[] }) => {
  if (!wins.length) return null

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '800' }}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {wins.map((win) => (
          <InlinePill key={win} label={formatDecisionCategory(win)} tone="accent" />
        ))}
      </View>
    </View>
  )
}

const WinnerBadge = ({ compare }: { compare: CompareResult }) => {
  const winner = normalizeWinnerSide(compare.overall_winner, compare.phone_a, compare.phone_b)
  const contextDecision = isContextDecision(compare)

  if (!winner && !contextDecision) return null

  const title = contextDecision
    ? compare.summary?.headline ?? 'This is a context call'
    : winner === 'tie'
      ? compare.summary?.headline ?? 'Very close overall'
      : compare.summary?.headline ??
        `${winner === 'a' ? compare.phone_a.name : compare.phone_b.name} leads overall`
  const description = contextDecision
    ? compare.summary?.subheadline ??
      compare.decision_context?.note ??
      'Decide is balancing specs, price, ownership, software, resale, and buyer context instead of forcing a simple spec-table winner.'
    : compare.summary?.subheadline ??
      'Decide is comparing current prices, score breakdowns, and specification rows side by side.'

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.sm,
        backgroundColor: theme.colors.accentSubtle,
        borderColor: '#99F6E4',
      }}
    >
      <Text
        style={{
          color: theme.colors.accentBrand,
          fontSize: 12,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {contextDecision ? 'Context call' : 'Overall read'}
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900', lineHeight: 22 }}>
        {title}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {description}
      </Text>
      {contextDecision ? (
        <View style={{ gap: theme.spacing.sm }}>
          <CategoryWinPills
            title={`${compare.phone_a.name} is stronger for`}
            wins={compare.decision_context?.category_wins_a ?? []}
          />
          <CategoryWinPills
            title={`${compare.phone_b.name} is stronger for`}
            wins={compare.decision_context?.category_wins_b ?? []}
          />
        </View>
      ) : null}
    </SurfaceCard>
  )
}

const formatSignalLabel = (value: string) =>
  value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const signalTone = (value: string) =>
  ['strong', 'good', 'fair'].includes(value) ? 'accent' : 'muted'

const OwnershipSignalTile = ({
  label,
  status,
  summary,
}: {
  label: string
  status: string
  summary: string
}) => (
  <View
    style={{
      gap: theme.spacing.xs,
      borderRadius: theme.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      backgroundColor: theme.colors.surfaceHigh,
      padding: theme.spacing.md,
    }}
  >
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.xs }}>
      <Text
        style={{
          color: theme.colors.inkMuted,
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
      <InlinePill label={formatSignalLabel(status)} tone={signalTone(status)} />
    </View>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
      {summary}
    </Text>
  </View>
)

const OwnershipCard = ({
  title,
  signals,
}: {
  title: string
  signals: NonNullable<CompareResult['ownership']>['phone_a']
}) => (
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
        Ownership read
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '900', lineHeight: 24 }}>
        {title}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        These signals are the longer-term layer Decide brings into the compare, so the better phone is not reduced to specs alone.
      </Text>
    </View>
    <OwnershipSignalTile
      label="Support runway"
      status={signals.longevity_signal.support_outlook}
      summary={signals.longevity_signal.summary}
    />
    <OwnershipSignalTile
      label="Repair reality"
      status={signals.repair_support_signal.outlook}
      summary={signals.repair_support_signal.summary}
    />
    <OwnershipSignalTile
      label="Resale confidence"
      status={signals.resale_value_signal.outlook}
      summary={signals.resale_value_signal.summary}
    />
  </SurfaceCard>
)

const PricesCard = ({
  phone,
  focusedVariant,
  isWinner,
  prices,
}: {
  phone: PhoneDetail
  focusedVariant?: FocusedCompareVariant
  isWinner: boolean
  prices: CurrentPrice[]
}) => {
  const router = useRouter()
  const trackedPrices = focusedVariant?.prices?.length ? focusedVariant.prices : prices
  const bestPrice = trackedPrices.length
    ? [...trackedPrices].sort((a, b) => a.price_ngn - b.price_ngn)[0]
    : null
  const freshness = getPriceFreshness(getFreshestScrapedAt(trackedPrices))
  const freshnessLabel = bestPrice && freshness.ageDays == null ? 'Tracked' : freshness.label
  const freshnessTone = freshness.tone === 'fresh' ? 'accent' : 'muted'
  const focusedLabel = focusedVariant?.label?.trim() || null
  const focusedRam = focusedVariant?.ram_gb ?? phone.ram_gb
  const focusedStorage = focusedVariant?.storage_gb ?? phone.storage_gb

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.inkMuted,
            fontSize: 12,
            fontWeight: '900',
            letterSpacing: 1.2,
            textTransform: 'uppercase',
          }}
        >
          {phone.brand_name}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900', lineHeight: 28 }}>
          {phone.name}
        </Text>
        {isWinner ? <InlinePill label="Overall edge" tone="accent" /> : null}
      </View>

      {focusedLabel ? (
        <View
          style={{
            gap: theme.spacing.sm,
            borderRadius: theme.radii.lg,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            backgroundColor: theme.colors.surfaceHigh,
            padding: theme.spacing.md,
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            <Text
              style={{
                color: theme.colors.accentBrand,
                fontSize: 11,
                fontWeight: '900',
                letterSpacing: 1,
                textTransform: 'uppercase',
              }}
            >
              Tracked pricing focus
            </Text>
            {focusedVariant?.is_default ? (
              <InlinePill label="Default tracked config" tone="accent" />
            ) : null}
          </View>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900' }}>
            {focusedLabel}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Compare is currently pricing this phone through the tracked configuration Decide can support cleanly right now, so the price, RAM, and storage rows stay aligned.
          </Text>
        </View>
      ) : null}

      {bestPrice ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.xs }}>
          <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
            {formatFullNaira(bestPrice.price_ngn)}
          </Text>
          <Text style={{ color: theme.colors.inkMuted, fontSize: 13 }}>
            on {STORE_LABELS[bestPrice.store] ?? bestPrice.store}
          </Text>
          <InlinePill label={freshnessLabel} tone={freshnessTone} />
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          No trusted tracked store price is available for this configuration yet.
        </Text>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        <InlinePill label={`RAM ${focusedRam ? `${focusedRam}GB` : 'n/a'}`} tone="muted" />
        <InlinePill label={`Storage ${focusedStorage ? `${focusedStorage}GB` : 'n/a'}`} tone="muted" />
        <InlinePill label={`Battery ${phone.battery_mah ? `${phone.battery_mah}mAh` : 'n/a'}`} tone="muted" />
        <InlinePill label={`Display ${phone.refresh_rate_hz ? `${phone.refresh_rate_hz}Hz` : 'n/a'}`} tone="muted" />
      </View>

      <View style={{ gap: theme.spacing.xs }}>
        <AppButton
          variant="ghost"
          onPress={() =>
            router.push({
              pathname: '/phones/[slug]',
              params: {
                slug: phone.slug,
                ...(focusedVariant?.id ? { variant_id: String(focusedVariant.id) } : {}),
              },
            } as never)
          }
        >
          View this configuration
        </AppButton>
        {phone.variants && phone.variants.length > 1 ? (
          <AppButton
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/phones/[slug]', params: { slug: phone.slug } } as never)
            }
          >
            View other tracked variants
          </AppButton>
        ) : null}
      </View>
    </SurfaceCard>
  )
}

const CompareDistributionCard = ({
  compare,
  cheapestA,
  cheapestB,
}: {
  compare: CompareResult
  cheapestA: number | null
  cheapestB: number | null
}) => {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const compareUrl = buildWebCompareUrl(compare.phone_a.slug, compare.phone_b.slug)
  const snapshotSummary = buildSnapshotSummary(compare, cheapestA, cheapestB)
  const shareMessage = `${snapshotSummary}\n\nOpen the full Decide comparison:\n${compareUrl}`

  const resetCopyState = () => {
    setTimeout(() => setCopyState('idle'), COPY_RESET_MS)
  }

  const handleCopy = async () => {
    try {
      await Share.share({
        title: 'Decide compare link',
        message: compareUrl,
        url: compareUrl,
      })
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    } finally {
      resetCopyState()
    }
  }

  const handleShare = async () => {
    await Share.share({
      title: `${compare.phone_a.name} vs ${compare.phone_b.name}`,
      message: shareMessage,
      url: compareUrl,
    })
  }

  const handleShareSnapshot = async () => {
    await Share.share({
      title: 'Decide compare snapshot',
      message: snapshotSummary,
    })
  }

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.colors.surfaceHigh,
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
          Share this comparison
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          Send, copy, or share a compact Decide snapshot
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          The web link opens the richer public compare page. The snapshot summary is built for WhatsApp, notes, and quick buyer conversations.
        </Text>
      </View>

      <SurfaceCard
        style={{
          gap: theme.spacing.xs,
          backgroundColor: theme.colors.surface,
          borderColor: '#CCFBF1',
        }}
      >
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
          Snapshot
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {snapshotSummary}
        </Text>
      </SurfaceCard>

      <View style={{ gap: theme.spacing.sm }}>
        <AppButton fullWidth onPress={handleShare}>
          Share comparison
        </AppButton>
        <AppButton fullWidth variant="secondary" onPress={handleCopy}>
          {copyState === 'copied'
            ? 'Link ready to share'
            : copyState === 'failed'
              ? 'Share failed'
              : 'Share/copy web link'}
        </AppButton>
        <AppButton fullWidth variant="ghost" onPress={handleShareSnapshot}>
          Share snapshot text
        </AppButton>
        <AppButton fullWidth variant="ghost" onPress={() => void Linking.openURL(compareUrl)}>
          Open public web compare
        </AppButton>
      </View>
    </SurfaceCard>
  )
}

export const CompareParityContent = () => {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const params = useLocalSearchParams<{
    slug_a?: string | string[]
    slug_b?: string | string[]
    left_variant_id?: string | string[]
    right_variant_id?: string | string[]
  }>()
  const comparePhonesInTray = useCompareStore((state) => state.phones)
  const [phoneA, phoneB] = comparePhonesInTray
  const routeSlugA = Array.isArray(params.slug_a) ? params.slug_a[0] : params.slug_a
  const routeSlugB = Array.isArray(params.slug_b) ? params.slug_b[0] : params.slug_b
  const leftVariantId = parseRouteNumber(params.left_variant_id)
  const rightVariantId = parseRouteNumber(params.right_variant_id)
  const compareSlugA = phoneA?.slug ?? routeSlugA
  const compareSlugB = phoneB?.slug ?? routeSlugB
  const stackSpecValues = width < 390

  const queryEnabled = Boolean(compareSlugA && compareSlugB)
  const compareQuery = useQuery({
    queryKey: ['compare-phones', compareSlugA, compareSlugB, leftVariantId, rightVariantId],
    queryFn: () =>
      comparePhones({
        slug_a: compareSlugA!,
        slug_b: compareSlugB!,
        left_variant_id: leftVariantId,
        right_variant_id: rightVariantId,
      }),
    enabled: queryEnabled,
  })

  const suggestionsQuery = useQuery({
    queryKey: ['compare-suggestions'],
    queryFn: () => getPhones({ limit: 18 }),
    enabled: !queryEnabled,
  })

  const suggestions = useMemo(
    () => buildCompareSuggestions(suggestionsQuery.data ?? []),
    [suggestionsQuery.data]
  )

  const cheapestA = useMemo(() => {
    const prices = compareQuery.data?.phone_a.prices ?? []
    return prices.length > 0 ? Math.min(...prices.map((price) => price.price_ngn)) : null
  }, [compareQuery.data])

  const cheapestB = useMemo(() => {
    const prices = compareQuery.data?.phone_b.prices ?? []
    return prices.length > 0 ? Math.min(...prices.map((price) => price.price_ngn)) : null
  }, [compareQuery.data])

  if (!queryEnabled) {
    return (
      <AppScreen
        eyebrow="Head-to-head decision page"
        title="Compare two phones with real buying context"
        subtitle="Decide compares Nigerian prices, score differences, ownership risk, and the rows that actually change which phone makes more sense for your money."
      >
        <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle, borderColor: '#99F6E4' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            <AppButton variant="secondary" onPress={() => router.push('/phones')}>
              Browse phones
            </AppButton>
            <AppButton variant="ghost" onPress={() => router.push('/deals/today' as never)}>
              Start from live deals
            </AppButton>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            <CompareHeroStat label="What you get" value="Prices, scores, key differences" />
            <CompareHeroStat label="Best use case" value="Two finalists, one decision" />
            <CompareHeroStat label="Next step" value="Shareable head-to-head page" />
          </View>
        </SurfaceCard>

        <View style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
            Start the right way
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            Use the path that matches where you are in the buying journey instead of treating compare as a dead-end utility.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            <JourneyCard
              eyebrow="Browse first"
              title="Still exploring the catalog?"
              description="Add phones from Browse when you want to build a shortlist naturally and compare only the serious candidates."
              actionLabel="Browse phones"
              onPress={() => router.push('/phones')}
            />
            <JourneyCard
              eyebrow="Deals first"
              title="Timing matters most?"
              description="Start with the live radar if price movement is what is likely to change your final decision."
              actionLabel="Open today's shortlist"
              onPress={() => router.push('/deals/today' as never)}
            />
            <JourneyCard
              eyebrow="Verdict first"
              title="Only one phone is in your head?"
              description="Use Analyze when you need a quick yes/no verdict before you even get to the compare stage."
              actionLabel="Analyze a phone"
              onPress={() => router.push('/analyze')}
            />
            <JourneyCard
              eyebrow="Shareable links"
              title="Already have a final pair?"
              description="The canonical compare pages are meant for clean sharing, revisitability, and stronger head-to-head reading."
              actionLabel="Use compare flow"
              onPress={() => router.push('/phones')}
            />
          </View>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
            Good head-to-head starting points
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            These catalog pairs are close enough in price or position to make comparison worth the effort.
          </Text>
          {suggestionsQuery.isLoading ? (
            <SurfaceCard style={{ gap: theme.spacing.xs }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                Finding useful pairs...
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Pulling catalog phones and grouping realistic head-to-heads.
              </Text>
            </SurfaceCard>
          ) : suggestions.length > 0 ? (
            <View style={{ gap: theme.spacing.sm }}>
              {suggestions.map((suggestion) => (
                <CompareSuggestionCard
                  key={`${suggestion.left.slug}-${suggestion.right.slug}`}
                  left={suggestion.left}
                  right={suggestion.right}
                  onOpen={() => pushSlugCompare(router, suggestion.left.slug, suggestion.right.slug)}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard style={{ gap: theme.spacing.sm }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                Build your own shortlist
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Add two phones from Browse and return here for the full decision page.
              </Text>
              <AppButton variant="secondary" fullWidth onPress={() => router.push('/phones')}>
                Browse phones
              </AppButton>
            </SurfaceCard>
          )}
        </View>
      </AppScreen>
    )
  }

  return (
    <AppScreen
      eyebrow="Side-by-side"
      title="Compare"
      subtitle={
        compareQuery.data
          ? `${compareQuery.data.phone_a.name} vs ${compareQuery.data.phone_b.name}`
          : `${phoneA?.name ?? routeSlugA ?? ''} vs ${phoneB?.name ?? routeSlugB ?? ''}`
      }
    >
      {compareQuery.isLoading ? (
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
            Loading comparison...
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            Pulling prices, Decide scores, and specification differences.
          </Text>
        </SurfaceCard>
      ) : compareQuery.isError ? (
        <SurfaceCard
          style={{
            gap: theme.spacing.xs,
            borderColor: '#FECACA',
            backgroundColor: theme.colors.errorSubtle,
          }}
        >
          <Text style={{ color: theme.colors.error, fontSize: 15, fontWeight: '800' }}>
            Could not load comparison
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            {(compareQuery.error as Error).message}
          </Text>
        </SurfaceCard>
      ) : compareQuery.data ? (
        <View style={{ gap: theme.spacing.lg }}>
          <WinnerBadge compare={compareQuery.data} />

          <CompareDistributionCard
            compare={compareQuery.data}
            cheapestA={cheapestA}
            cheapestB={cheapestB}
          />

          <View style={{ gap: theme.spacing.sm }}>
            <PhoneCompareCard
              title="Phone A"
              name={compareQuery.data.phone_a.name}
              brandName={compareQuery.data.phone_a.brand_name}
              imageUrl={compareQuery.data.phone_a.image_url}
              lowestPrice={cheapestA}
            />
            <View style={{ alignItems: 'center' }}>
              <InlinePill label="VS" tone="muted" />
            </View>
            <PhoneCompareCard
              title="Phone B"
              name={compareQuery.data.phone_b.name}
              brandName={compareQuery.data.phone_b.brand_name}
              imageUrl={compareQuery.data.phone_b.image_url}
              lowestPrice={cheapestB}
            />
          </View>

          <CompareSection
            title="Decide Scores"
            subtitle="Battery, camera, performance, and build side by side."
          >
            <SurfaceCard style={{ gap: theme.spacing.md }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>
                {compareQuery.data.phone_a.name}
              </Text>
              <ScoreBarGroup
                scores={{
                  battery: compareQuery.data.phone_a.score_battery,
                  camera: compareQuery.data.phone_a.score_camera,
                  performance: compareQuery.data.phone_a.score_performance,
                  build: compareQuery.data.phone_a.score_build,
                }}
              />
            </SurfaceCard>
            <SurfaceCard style={{ gap: theme.spacing.md }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>
                {compareQuery.data.phone_b.name}
              </Text>
              <ScoreBarGroup
                scores={{
                  battery: compareQuery.data.phone_b.score_battery,
                  camera: compareQuery.data.phone_b.score_camera,
                  performance: compareQuery.data.phone_b.score_performance,
                  build: compareQuery.data.phone_b.score_build,
                }}
              />
            </SurfaceCard>
          </CompareSection>

          <CompareSection
            title="Prices"
            subtitle="Tracked pricing focus for the cleanly supported configurations."
          >
            <PricesCard
              phone={compareQuery.data.phone_a}
              focusedVariant={compareQuery.data.focused_variants?.phone_a}
              isWinner={isWinnerForPhone(
                compareQuery.data.overall_winner,
                compareQuery.data.phone_a,
                'a'
              )}
              prices={compareQuery.data.phone_a.prices}
            />
            <PricesCard
              phone={compareQuery.data.phone_b}
              focusedVariant={compareQuery.data.focused_variants?.phone_b}
              isWinner={isWinnerForPhone(
                compareQuery.data.overall_winner,
                compareQuery.data.phone_b,
                'b'
              )}
              prices={compareQuery.data.phone_b.prices}
            />
          </CompareSection>

          {compareQuery.data.ownership ? (
            <CompareSection
              title="Long-term ownership"
              subtitle="Specs and price are only the first layer. This compares support runway, repair friction, and resale confidence in the local market."
            >
              <OwnershipCard
                title={compareQuery.data.phone_a.name}
                signals={compareQuery.data.ownership.phone_a}
              />
              <OwnershipCard
                title={compareQuery.data.phone_b.name}
                signals={compareQuery.data.ownership.phone_b}
              />
            </CompareSection>
          ) : null}

          <CompareSection
            title="Specifications"
            subtitle="Priority rows matter more to Decide's recommendation logic and are highlighted below."
          >
            <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
              {compareQuery.data.rows.map((row, index) => (
                (() => {
                  const rowWinner = normalizeWinnerSide(
                    row.winner,
                    compareQuery.data.phone_a,
                    compareQuery.data.phone_b
                  )
                  const rowWinnerLabel = winnerLabel(
                    rowWinner,
                    compareQuery.data.phone_a.name,
                    compareQuery.data.phone_b.name
                  )

                  return (
                <View
                  key={row.label}
                  style={{
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: theme.colors.stroke,
                    gap: theme.spacing.sm,
                    backgroundColor: row.is_priority_row
                      ? theme.colors.accentSubtle
                      : theme.colors.surface,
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
                    <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                      {row.label}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                      {row.is_priority_row ? <InlinePill label="Priority row" tone="accent" /> : null}
                      {rowWinnerLabel ? <InlinePill label={rowWinnerLabel} tone="muted" /> : null}
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: stackSpecValues ? 'column' : 'row',
                      gap: theme.spacing.sm,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        gap: 4,
                        padding: theme.spacing.sm,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: theme.colors.stroke,
                        backgroundColor: theme.colors.surfaceHigh,
                      }}
                    >
                      <Text
                        style={{
                          color: theme.colors.inkMuted,
                          fontSize: 11,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        Phone A
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                        {formatCompareValue(row.phone_a_value)}
                      </Text>
                    </View>

                    <View
                      style={{
                        flex: 1,
                        gap: 4,
                        padding: theme.spacing.sm,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: theme.colors.stroke,
                        backgroundColor: theme.colors.surfaceHigh,
                      }}
                    >
                      <Text
                        style={{
                          color: theme.colors.inkMuted,
                          fontSize: 11,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        Phone B
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                        {formatCompareValue(row.phone_b_value)}
                      </Text>
                    </View>
                  </View>
                </View>
                  )
                })()
              ))}
            </SurfaceCard>
          </CompareSection>
        </View>
      ) : null}
    </AppScreen>
  )
}

