import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Linking, Pressable, Text, View, useWindowDimensions } from 'react-native'

import { getPhoneBySlug, getPhoneMarketplaceOffers, getPhones } from '@/api/phones'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { MustCheckPanel } from '@/components/phone/MustCheckPanel'
import { PhoneSpecSheet } from '@/components/phone/PhoneSpecSheet'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { SavePhoneButton } from '@/components/phone/SyncedSavePhoneButton'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { PriceAlertSheet } from '@/features/phones/components/PriceAlertSheet'
import { PhoneReviewsParitySection } from '@/features/phones/components/PhoneReviewsParitySection'
import { ComparePhone, CurrentPrice, MarketplaceOffer, PhoneSummary } from '@/types/domain'
import { getBestAlternative } from '@/utils/bestAlternative'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getMarketConfidence, getMarketConfidenceColors } from '@/utils/marketConfidence'
import { getPriceFreshness } from '@/utils/priceFreshness'
import { getPriceVerdict, getPriceVerdictColors, PriceVerdict } from '@/utils/priceVerdict'

const Divider = () => (
  <View
    style={{
      height: 1,
      backgroundColor: theme.colors.stroke,
    }}
  />
)

const formatCheckedAt = (value: string) => {
  const date = new Date(value)
  const diffMs = Date.now() - date.getTime()
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60_000))

  if (diffMinutes < 1) return 'Updated just now'
  if (diffMinutes < 60) return `Updated ${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `Updated ${diffHours} hour${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.floor(diffHours / 24)
  return `Updated ${diffDays} day${diffDays === 1 ? '' : 's'} ago`
}

const PriceCard = ({
  store,
  price,
  inStock,
  url,
  scrapedAt,
  verdict,
}: {
  store: string
  price: number
  inStock: boolean
  url: string | null
  scrapedAt: string
  verdict?: PriceVerdict | null
}) => {
  const freshness = getPriceFreshness(scrapedAt)
  const verdictColors = verdict ? getPriceVerdictColors(verdict.tone) : null
  return (
  <SurfaceCard
    style={{
      gap: theme.spacing.sm,
      borderColor: freshness.tone === 'fresh' ? '#B2F5EA' : theme.colors.stroke,
      backgroundColor: freshness.tone === 'fresh' ? theme.colors.accentSubtle : theme.colors.surface,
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
      <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
        {store}
      </Text>
      <InlinePill label={freshness.label} tone={freshness.tone === 'fresh' ? 'accent' : 'muted'} />
    </View>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
          {formatFullNaira(price)}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
          {formatCheckedAt(scrapedAt)}
        </Text>
      </View>
      <InlinePill label={inStock ? 'In stock' : 'Out of stock'} tone={inStock ? 'accent' : 'muted'} />
    </View>
    {verdict && verdictColors ? (
      <View
        style={{
          gap: 4,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: verdictColors.borderColor,
          backgroundColor: verdictColors.backgroundColor,
        }}
      >
        <Text
          style={{
            color: verdictColors.textColor,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 0.6,
            textTransform: 'uppercase',
          }}
        >
          {verdict.label}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
          {verdict.detail}
        </Text>
      </View>
    ) : null}
    {url ? (
      <Pressable onPress={() => void Linking.openURL(url)}>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
          Open store
        </Text>
      </Pressable>
    ) : null}
  </SurfaceCard>
  )
}

const formatMarketplaceConfidence = (score: number | null | undefined) => {
  if (typeof score !== 'number') return null
  const percent = score > 1 ? score : score * 100
  return `${Math.max(0, Math.min(100, Math.round(percent)))}% match`
}

const marketplaceQualityLabel: Record<string, string> = {
  strong_lead: 'Strong lead',
  fair_lead: 'Fair lead',
  context_only: 'Context only',
  risky: 'High risk',
}

const getMarketplaceRiskTone = (risk?: string) => {
  if (risk === 'low') return theme.colors.success
  if (risk === 'high') return theme.colors.error
  return theme.colors.warning
}

const getMarketplaceSafeSteps = (steps?: string[] | null) =>
  Array.isArray(steps) && steps.length > 0
    ? steps
    : [
        'Inspect the exact phone before paying.',
        'Confirm IMEI, SIM status, screen, charging, cameras, and biometrics.',
        'Use a trusted person near the seller if you cannot inspect it yourself.',
        'Meet in a safe public place and keep evidence of the transaction.',
      ]

const MarketplaceOffersCard = ({ offers }: { offers: MarketplaceOffer[] }) => {
  const visibleOffers = offers.slice(0, 3)

  if (visibleOffers.length === 0) return null

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.md,
        borderColor: '#FDE68A',
        backgroundColor: '#FFFBEB',
      }}
    >
      <View style={{ gap: 4 }}>
        <Text
          style={{
            color: '#B45309',
            fontSize: 12,
            fontWeight: '900',
            letterSpacing: 1.6,
            textTransform: 'uppercase',
          }}
        >
          Marketplace signals
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
          Jiji used-market context
        </Text>
        <Text style={{ color: '#92400E', fontSize: 13, lineHeight: 20 }}>
          These are not trusted current retail prices. Use them only to understand the
          street/used-market range, then inspect the device and seller carefully before paying.
        </Text>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        {visibleOffers.map((offer) => {
          const confidenceLabel = formatMarketplaceConfidence(offer.confidence_score)
          const riskLevel = offer.risk_level ?? 'medium'
          const dealQuality = offer.deal_quality ?? 'context_only'
          const reasonLabels =
            Array.isArray(offer.reason_labels) && offer.reason_labels.length > 0
              ? offer.reason_labels
              : []
          const locationLabel =
            [offer.location, offer.condition_label].filter(Boolean).join(' - ') ||
            'Marketplace listing'

          return (
            <SurfaceCard
              key={offer.id}
              style={{
                gap: theme.spacing.sm,
                borderColor: '#FDE68A',
                backgroundColor: 'rgba(255, 255, 255, 0.78)',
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
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900' }}
                  >
                    {offer.listing_title}
                  </Text>
                  <Text style={{ color: '#92400E', fontSize: 19, fontWeight: '900' }}>
                    {formatFullNaira(offer.price_ngn)}
                  </Text>
                  <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
                    {locationLabel}
                  </Text>
                  <Text style={{ color: '#92400E', fontSize: 12, lineHeight: 18 }}>
                    {offer.buyer_note ??
                      'Use this as street-price context only. Inspect the phone and seller before paying.'}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end', gap: theme.spacing.sm }}>
                  <Text
                    style={{
                      color: getMarketplaceRiskTone(riskLevel),
                      fontSize: 11,
                      fontWeight: '900',
                      letterSpacing: 0.8,
                      textTransform: 'uppercase',
                    }}
                  >
                    {riskLevel} risk
                  </Text>
                  <InlinePill
                    label={marketplaceQualityLabel[dealQuality] ?? 'Context only'}
                    tone="muted"
                  />
                  {confidenceLabel ? (
                    <View
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: theme.radii.pill,
                        backgroundColor: '#FEF3C7',
                      }}
                    >
                      <Text style={{ color: '#92400E', fontSize: 12, fontWeight: '900' }}>
                        {confidenceLabel}
                      </Text>
                    </View>
                  ) : null}
                  <Pressable onPress={() => void Linking.openURL(offer.url)}>
                    <Text
                      style={{
                        color: theme.colors.accentBrand,
                        fontSize: 12,
                        fontWeight: '900',
                      }}
                    >
                      Open listing
                    </Text>
                  </Pressable>
                </View>
              </View>

              {reasonLabels.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                  {reasonLabels.slice(0, 3).map((reason) => (
                    <InlinePill key={reason} label={reason} tone="muted" />
                  ))}
                </View>
              ) : null}
            </SurfaceCard>
          )
        })}
      </View>

      <SurfaceCard style={{ gap: theme.spacing.xs, borderColor: '#FDE68A', backgroundColor: '#FFFFFFAA' }}>
        <Text
          style={{
            color: '#B45309',
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          Safe buying steps
        </Text>
        {getMarketplaceSafeSteps(visibleOffers[0]?.safe_buying_steps)
          .slice(0, 4)
          .map((step) => (
            <Text key={step} style={{ color: '#92400E', fontSize: 12, lineHeight: 18 }}>
              - {step}
            </Text>
          ))}
      </SurfaceCard>
    </SurfaceCard>
  )
}

const getLowestPrice = (
  prices: Array<{ price_ngn: number; in_stock?: boolean }>
): number | null => {
  const validPrices = prices.filter((price) => price.price_ngn > 0)
  return validPrices.length > 0
    ? Math.min(...validPrices.map((price) => price.price_ngn))
    : null
}

const getLowestInStockPrice = (
  prices: Array<{ price_ngn: number; in_stock?: boolean }>
): number | null => {
  const validPrices = prices.filter((price) => price.in_stock && price.price_ngn > 0)
  return validPrices.length > 0
    ? Math.min(...validPrices.map((price) => price.price_ngn))
    : null
}

const mapPhoneToComparePhone = (phone: {
  id: number
  slug: string
  name: string
  image_url: string | null
  brand_name: string
  os_type: 'android' | 'ios'
}): ComparePhone => ({
  id: phone.id,
  slug: phone.slug,
  name: phone.name,
  image_url: phone.image_url,
  brand_name: phone.brand_name,
  os_type: phone.os_type,
})

const pushSlugRoute = (
  router: ReturnType<typeof useRouter>,
  pathname: string,
  slug: string
) => {
  router.push({ pathname, params: { slug } } as never)
}

const MarketConfidencePanel = ({
  confidence,
}: {
  confidence: NonNullable<ReturnType<typeof getMarketConfidence>>
}) => {
  const colors = getMarketConfidenceColors(confidence.tone)

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.sm,
        borderColor: colors.borderColor,
        backgroundColor: colors.backgroundColor,
      }}
    >
      <View style={{ gap: 4 }}>
        <Text
          style={{
            color: colors.textColor,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 0.8,
            textTransform: 'uppercase',
          }}
        >
          Market confidence
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
          {confidence.label}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {confidence.detail}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {confidence.signals.map(([label, value]) => (
          <SurfaceCard
            key={label}
            style={{ flex: 1, minWidth: 118, gap: 3, backgroundColor: 'rgba(255, 255, 255, 0.72)' }}
          >
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 10,
                fontWeight: '900',
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              {label}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '900' }}>
              {value}
            </Text>
          </SurfaceCard>
        ))}
      </View>
    </SurfaceCard>
  )
}

const BestAlternativePanel = ({
  currentSlug,
  alternative,
}: {
  currentSlug: string
  alternative: NonNullable<ReturnType<typeof getBestAlternative>>
}) => {
  const router = useRouter()

  return (
    <SurfaceCard style={{ gap: theme.spacing.md, borderColor: '#BFE8E2', backgroundColor: theme.colors.surface }}>
      <View style={{ gap: theme.spacing.sm }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 0.8,
            textTransform: 'uppercase',
          }}
        >
          Best alternative right now
        </Text>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' }}>
          <PhoneThumbnail
            imageUrl={alternative.phone.image_url}
            name={alternative.phone.name}
            size={58}
          />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
              {alternative.phone.name}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
              {alternative.phone.brand_name} - {formatCompactNaira(alternative.price)}
            </Text>
          </View>
          {alternative.isCrossOs ? <InlinePill label="Cross-OS" tone="muted" /> : null}
        </View>
      </View>

      <View style={{ gap: theme.spacing.xs }}>
        {alternative.reasons.slice(0, 2).map((reason) => (
          <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {'\u2022'} {reason}
          </Text>
        ))}
        {alternative.cautions.slice(0, 1).map((caution) => (
          <Text key={caution} style={{ color: '#92400E', fontSize: 13, lineHeight: 20 }}>
            {'\u2022'} {caution}
          </Text>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <View style={{ flex: 1, minWidth: 140 }}>
          <AppButton
            fullWidth
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/compare',
                params: { slug_a: currentSlug, slug_b: alternative.phone.slug },
              } as never)
            }
          >
            Compare both
          </AppButton>
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <AppButton
            fullWidth
            variant="ghost"
            onPress={() => pushSlugRoute(router, '/phones/[slug]', alternative.phone.slug)}
          >
            View alternative
          </AppButton>
        </View>
      </View>
    </SurfaceCard>
  )
}

const NearbyPhoneRow = ({
  phone,
  price,
  isInTray,
  canAddToTray,
  onOpen,
  onToggleCompare,
  stackActions,
}: {
  phone: PhoneSummary
  price: number | null
  isInTray: boolean
  canAddToTray: boolean
  onOpen: () => void
  onToggleCompare: () => void
  stackActions: boolean
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => ({
        opacity: pressed ? 0.96 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={56} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
            {phone.brand_name}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
            {phone.name}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
            {formatCompactNaira(price)}
          </Text>
        </View>
        <InlinePill
          label={
            phone.gray_market_risk === 'low'
              ? 'Low risk'
              : phone.gray_market_risk === 'medium'
                ? 'Verify'
                : 'Gray market'
          }
          tone={phone.gray_market_risk === 'low' ? 'accent' : 'muted'}
        />
      </View>
    </Pressable>

    <View
      style={{
        flexDirection: stackActions ? 'column' : 'row',
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1 }}>
        <AppButton
          fullWidth
          variant={isInTray ? 'secondary' : 'ghost'}
          disabled={!canAddToTray}
          onPress={onToggleCompare}
        >
          {isInTray ? 'In comparison' : 'Compare'}
        </AppButton>
      </View>
      <View style={{ flex: 1 }}>
        <AppButton fullWidth variant="secondary" onPress={onOpen}>
          View details
        </AppButton>
      </View>
    </View>
  </SurfaceCard>
)

const DetailActionCard = ({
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
  <Pressable onPress={onPress}>
    {({ pressed }) => (
      <SurfaceCard
        style={{
          gap: theme.spacing.xs,
          opacity: pressed ? 0.96 : 1,
          borderColor: pressed ? theme.colors.accentBrand : theme.colors.stroke,
          backgroundColor: pressed ? theme.colors.accentSubtle : theme.colors.surface,
        }}
      >
        <Text
          style={{
            color: theme.colors.inkMuted,
            fontSize: 11,
            fontWeight: '800',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          {title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {description}
        </Text>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800' }}>
          {actionLabel}
        </Text>
      </SurfaceCard>
    )}
  </Pressable>
)

export const PhoneDetailParityContent = () => {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const params = useLocalSearchParams<{ slug: string }>()
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug
  const addPhone = useCompareStore((state) => state.addPhone)
  const removePhone = useCompareStore((state) => state.removePhone)
  const isTrayFull = useCompareStore((state) => state.isTrayFull())
  const getFilledSlots = useCompareStore((state) => state.getFilledSlots)
  const stackDetailActions = width < 390
  const compactHeroTitle = width < 390
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)

  const phoneQuery = useQuery({
    queryKey: ['phone-detail', slug],
    queryFn: () => getPhoneBySlug(slug!),
    enabled: Boolean(slug),
  })

  const marketplaceQuery = useQuery({
    queryKey: ['phone-marketplace-offers', slug],
    queryFn: () => getPhoneMarketplaceOffers(slug!),
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
  })

  const trackedVariants = useMemo(
    () => (phoneQuery.data?.variants ?? []).filter((variant) => variant.prices.length > 0),
    [phoneQuery.data?.variants]
  )
  const selectedVariant = useMemo(() => {
    if (trackedVariants.length === 0) return null

    return (
      (selectedVariantId
        ? trackedVariants.find((variant) => variant.id === selectedVariantId)
        : null) ??
      trackedVariants.find((variant) => variant.is_default) ??
      trackedVariants[0] ??
      null
    )
  }, [selectedVariantId, trackedVariants])
  const selectedPrices = useMemo<CurrentPrice[]>(
    () =>
      selectedVariant?.prices.length
        ? selectedVariant.prices
        : phoneQuery.data?.prices ?? [],
    [phoneQuery.data?.prices, selectedVariant]
  )
  const lowestInStockPrice = useMemo(() => {
    return getLowestInStockPrice(selectedPrices)
  }, [selectedPrices])
  const lowestAnySelectedPrice = useMemo(() => {
    return getLowestPrice(selectedPrices)
  }, [selectedPrices])
  const otherTrackedVariants = useMemo(() => {
    if (!selectedVariant) return trackedVariants
    return trackedVariants.filter((variant) => variant.id !== selectedVariant.id)
  }, [selectedVariant, trackedVariants])

  const phoneData = phoneQuery.data ?? null
  const referencePrice = lowestInStockPrice ?? lowestAnySelectedPrice
  const marketConfidence = useMemo(
    () => getMarketConfidence(selectedPrices),
    [selectedPrices]
  )
  const currentPhoneCompare = phoneData ? mapPhoneToComparePhone(phoneData) : null
  const compareSlots = getFilledSlots()

  const isCurrentPhoneInTray = useCompareStore((state) =>
    phoneData ? state.isInTray(phoneData.slug) : false
  )

  const nearbyPhonesQuery = useQuery({
    queryKey: ['phone-detail-nearby', phoneData?.slug, referencePrice],
    queryFn: () =>
      getPhones({
        limit: 36,
        min_price: referencePrice
          ? Math.max(20_000, Math.floor(referencePrice * 0.72))
          : undefined,
        max_price: referencePrice ? Math.ceil(referencePrice * 1.28) : undefined,
      }),
    enabled: Boolean(phoneData),
  })

  const bestAlternative = useMemo(
    () =>
      phoneData
        ? getBestAlternative(phoneData, nearbyPhonesQuery.data ?? [], referencePrice)
        : null,
    [nearbyPhonesQuery.data, phoneData, referencePrice]
  )

  const nearbyPhones = useMemo(() => {
    if (!phoneData) return []

    return (nearbyPhonesQuery.data ?? [])
      .filter((candidate) => candidate.slug !== phoneData.slug)
      .sort((candidateA, candidateB) => {
        const candidateAPrice = getLowestPrice(candidateA.prices) ?? Number.MAX_SAFE_INTEGER
        const candidateBPrice = getLowestPrice(candidateB.prices) ?? Number.MAX_SAFE_INTEGER

        if (referencePrice == null) {
          return candidateAPrice - candidateBPrice
        }

        return (
          Math.abs(candidateAPrice - referencePrice) -
          Math.abs(candidateBPrice - referencePrice)
        )
      })
      .slice(0, 3)
  }, [nearbyPhonesQuery.data, phoneData, referencePrice])

  if (!slug) {
    return (
      <AppScreen title="Phone detail" subtitle="Missing slug for the phone detail route.">
        <EmptyState
          title="This phone link is incomplete"
          message="Open this screen from a real phone card so Decide can load the correct detail view."
          actions={[
            {
              label: 'Back to phones',
              onPress: () => router.push('/phones'),
            },
          ]}
          tone="warning"
        />
      </AppScreen>
    )
  }

  if (phoneQuery.isLoading) {
    return (
      <AppScreen title="Phone detail" subtitle="Loading phone detail from your Decide API.">
        <LoadingState
          title="Loading phone details..."
          message="Pulling the live prices, scores, specifications, and market notes for this phone."
        />
      </AppScreen>
    )
  }

  if (phoneQuery.isError || !phoneQuery.data) {
    return (
      <AppScreen title="Phone detail" subtitle="We could not load this phone right now.">
        <ErrorState
          title="Could not load this phone"
          message={(phoneQuery.error as Error)?.message ?? 'Try again from the browse page.'}
          actions={[
            {
              label: 'Try again',
              onPress: () => void phoneQuery.refetch(),
            },
            {
              label: 'Back to phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      </AppScreen>
    )
  }

  const phone = phoneQuery.data!
  const marketplaceOffers = marketplaceQuery.data?.offers ?? []
  const hasTrustedLivePrice = lowestInStockPrice !== null
  const showMarketplaceContextNotice = !hasTrustedLivePrice && marketplaceOffers.length > 0
  const hasGrayMarketRisk = phone.gray_market_risk !== 'low'
  const compareSlotsFilled = compareSlots.length
  const canToggleCurrentPhone = !isTrayFull || isCurrentPhoneInTray
  const compareTargetParams =
    compareSlotsFilled >= 2
      ? {
          slug_a: compareSlots[0].slug,
          slug_b: compareSlots[1].slug,
        }
      : undefined

  return (
    <AppScreen
      eyebrow="Phone detail"
      title={phone.name}
      subtitle={`${phone.brand_name} - ${phone.os_type === 'ios' ? 'iOS' : 'Android'}`}
    >
      <Pressable onPress={() => router.push('/phones')}>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '700' }}>
          Back to phones
        </Text>
      </Pressable>

      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <View
          style={{
            minHeight: 220,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radii.xl,
            backgroundColor: theme.colors.surfaceHigh,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.lg,
          }}
        >
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={156} />
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 13, fontWeight: '600' }}>
              {phone.brand_name}
            </Text>
            <Text
              style={{
                color: theme.colors.ink,
                fontSize: compactHeroTitle ? 24 : 28,
                fontWeight: '900',
                lineHeight: compactHeroTitle ? 30 : 34,
              }}
            >
              {phone.name}
            </Text>
          </View>

          {phone.tags.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
              {phone.tags.map((tag) => (
                <InlinePill key={tag} label={tag} />
              ))}
            </View>
          ) : null}

          {hasGrayMarketRisk ? (
            <View
              style={{
                gap: 4,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: '#FDE68A',
                backgroundColor: theme.colors.warningSubtle,
              }}
            >
              <Text style={{ color: theme.colors.warning, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
                {phone.gray_market_risk === 'high' ? 'High gray market risk' : 'Verify before buying'}
              </Text>
              {phone.gray_market_note ? (
                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  {phone.gray_market_note}
                </Text>
              ) : null}
            </View>
          ) : null}

          <SurfaceCard
            style={{
              gap: theme.spacing.sm,
              backgroundColor: theme.colors.surfaceHigh,
              borderColor: '#BFE8E2',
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
                Used phone guide
              </Text>
              <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
                Buying this used in Nigeria?
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Open Decide's model-specific used-phone guide for red flags, seller questions, and the checks to run before you pay.
              </Text>
            </View>
            <AppButton
              fullWidth
              variant="secondary"
              onPress={() => pushSlugRoute(router, '/used/[slug]', phone.slug)}
            >
              Open used guide
            </AppButton>
          </SurfaceCard>

          <MustCheckPanel
            osType={phone.os_type}
            brandName={phone.brand_name}
            phoneName={phone.name}
          />

          {trackedVariants.length > 0 ? (
            <SurfaceCard
              style={{
                gap: theme.spacing.md,
                backgroundColor: theme.colors.accentSubtle,
                borderColor: '#BFE8E2',
              }}
            >
              <View style={{ gap: 4 }}>
                <Text
                  style={{
                    color: theme.colors.accentBrand,
                    fontSize: 12,
                    fontWeight: '900',
                    letterSpacing: 0.7,
                    textTransform: 'uppercase',
                  }}
                >
                  Buying configuration
                </Text>
                <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
                  {selectedVariant?.label ?? 'Tracked phone configuration'}
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  Prices, alerts, and the store list below follow this RAM/storage option so you do not mix variant pricing while deciding.
                </Text>
              </View>

              {trackedVariants.length > 1 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                  {trackedVariants.map((variant) => {
                    const active = selectedVariant?.id === variant.id
                    const variantBestPrice = getLowestInStockPrice(variant.prices)

                    return (
                      <Pressable key={variant.id} onPress={() => setSelectedVariantId(variant.id)}>
                        <View
                          style={{
                            gap: 3,
                            minWidth: 132,
                            paddingHorizontal: theme.spacing.sm,
                            paddingVertical: theme.spacing.sm,
                            borderRadius: theme.radii.lg,
                            borderWidth: 1,
                            borderColor: active ? theme.colors.accentBrand : theme.colors.stroke,
                            backgroundColor: active ? '#FFFFFF' : theme.colors.surfaceHigh,
                          }}
                        >
                          <Text
                            style={{
                              color: active ? theme.colors.accentBrand : theme.colors.ink,
                              fontSize: 13,
                              fontWeight: '900',
                            }}
                          >
                            {variant.label}
                          </Text>
                          <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
                            {variantBestPrice
                              ? `Best ${formatCompactNaira(variantBestPrice)}`
                              : 'Waiting for price'}
                          </Text>
                        </View>
                      </Pressable>
                    )
                  })}
                </View>
              ) : null}
            </SurfaceCard>
          ) : null}

          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '800' }}>
              {formatCompactNaira(lowestInStockPrice)}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Verified tracked-store prices from trusted sources like Jumia and Slot{selectedVariant ? ` for ${selectedVariant.label}` : ''}. Jiji and other marketplace signals are context only, not trusted retail price truth.
            </Text>
            {showMarketplaceContextNotice ? (
              <Text style={{ color: '#B45309', fontSize: 13, lineHeight: 20 }}>
                No trusted Jumia or Slot price is live yet. Jiji used-market context is available below to help you understand the street range while you keep verifying the phone.
              </Text>
            ) : null}
          </View>

          {marketConfidence ? <MarketConfidencePanel confidence={marketConfidence} /> : null}

          {bestAlternative ? (
            <BestAlternativePanel currentSlug={phone.slug} alternative={bestAlternative} />
          ) : null}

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
              Decide first
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Use the tracked prices as context, then keep the phone inside Decide long enough to read the verdict or compare path before you leave for a retailer.
            </Text>
            <View
              style={{
                flexDirection: stackDetailActions ? 'column' : 'row',
                gap: theme.spacing.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="secondary"
                  onPress={() => pushSlugRoute(router, '/buy-now-or-wait/[slug]', phone.slug)}
                >
                  Read buy or wait
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="ghost"
                  onPress={() => pushSlugRoute(router, '/still-worth-it/[slug]', phone.slug)}
                >
                  Still worth it
                </AppButton>
              </View>
            </View>
            <View
              style={{
                flexDirection: stackDetailActions ? 'column' : 'row',
                gap: theme.spacing.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="ghost"
                  onPress={() => pushSlugRoute(router, '/price-history/[slug]', phone.slug)}
                >
                  Price history
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="ghost"
                  onPress={() =>
                    router.push({
                      pathname: '/compare',
                      params: compareTargetParams,
                    })
                  }
                >
                  Compare phones
                </AppButton>
              </View>
            </View>
          </SurfaceCard>

          <View style={{ gap: theme.spacing.sm }}>
            <AppButton
              fullWidth
              variant={isCurrentPhoneInTray ? 'secondary' : 'ghost'}
              disabled={!canToggleCurrentPhone}
              onPress={() => {
                if (!currentPhoneCompare) return

                if (isCurrentPhoneInTray) {
                  removePhone(phone.slug)
                  return
                }

                addPhone(currentPhoneCompare)
              }}
            >
              {isCurrentPhoneInTray ? 'In comparison' : 'Compare this phone'}
            </AppButton>

            <View
              style={{
                flexDirection: stackDetailActions ? 'column' : 'row',
                alignItems: stackDetailActions ? 'flex-start' : 'center',
                justifyContent: 'space-between',
                gap: theme.spacing.sm,
              }}
            >
              <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18, flex: 1 }}>
                Add this phone to your comparison tray, then open Compare when you have two options you want to judge side by side.
              </Text>
              {compareSlotsFilled > 0 ? (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/compare',
                      params: compareTargetParams,
                    })
                  }
                >
                  <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
                    Open compare
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View
            style={{
              flexDirection: stackDetailActions ? 'column' : 'row',
              gap: theme.spacing.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              <SavePhoneButton
                phoneId={phone.id}
                phoneName={phone.name}
                variant="inline"
              />
            </View>
            <View style={{ flex: 1 }}>
              <PriceAlertSheet
                phoneId={phone.id}
                phoneName={phone.name}
                variantId={selectedVariant?.id ?? null}
                variantLabel={selectedVariant?.label ?? null}
                redirectTo={`/phones/${phone.slug}`}
                lowestPrice={lowestInStockPrice}
                buttonLabel="Set price alert"
                buttonVariant="secondary"
              />
            </View>
          </View>

          <SurfaceCard style={{ gap: theme.spacing.sm, backgroundColor: theme.colors.surfaceHigh }}>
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
                Need Decide's judgment?
              </Text>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                Move this phone into Analyze or hand it to the AI agent
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Analyze is better if you want a focused should-I-buy verdict. The AI agent is better if you want alternatives, comparisons, or a more open-ended recommendation.
              </Text>
            </View>
            <View
              style={{
                flexDirection: stackDetailActions ? 'column' : 'row',
                gap: theme.spacing.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: '/analyze',
                      params: { phone_slug: phone.slug },
                    })
                  }
                >
                  Analyze this phone
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  fullWidth
                  variant="ghost"
                  onPress={() =>
                    router.push({
                      pathname: '/assistant',
                      params: {
                        mode: 'agent',
                        prompt: `Should I buy ${phone.name}?`,
                      },
                    })
                  }
                >
                  Ask AI agent
                </AppButton>
              </View>
            </View>
          </SurfaceCard>

          {phone.local_support_note ? (
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              <Text style={{ color: theme.colors.ink, fontWeight: '700' }}>
                Local support:{' '}
              </Text>
              {phone.local_support_note}
            </Text>
          ) : null}
        </View>
      </SurfaceCard>

      <Divider />

      <View style={{ gap: theme.spacing.md }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          Tracked current store prices
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          Retailer exits open outside Decide. Use these verified Jumia and Slot prices as current buying context, then confirm the exact variant, seller, and location before paying.
        </Text>
        {selectedPrices.length > 0 ? (
          <View style={{ gap: theme.spacing.sm }}>
            {selectedPrices.map((price) => (
              <PriceCard
                key={`${price.store}-${price.variant_id ?? selectedVariant?.id ?? 'base'}-${price.scraped_at}`}
                store={price.store}
                price={price.price_ngn}
                inStock={price.in_stock}
                url={price.url}
                scrapedAt={price.scraped_at}
                verdict={getPriceVerdict(price.price_ngn, selectedPrices)}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            align="start"
            eyebrow="No live prices yet"
            title="Retailer prices have not been synced for this phone"
            message={
              marketplaceOffers.length > 0
                ? 'Trusted Jumia and Slot prices have not landed yet. Use the Jiji marketplace context below only as a street-range signal.'
                : 'This phone is in the catalog, but tracked store prices have not landed yet.'
            }
          />
        )}
      </View>

      {otherTrackedVariants.length > 0 ? (
        <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.surfaceHigh }}>
          <View style={{ gap: 4 }}>
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 12,
                fontWeight: '900',
                letterSpacing: 0.7,
                textTransform: 'uppercase',
              }}
            >
              Other tracked variants
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              These are the other RAM/storage combinations with live store pricing for this model.
            </Text>
          </View>
          <View style={{ gap: theme.spacing.sm }}>
            {otherTrackedVariants.map((variant) => {
              const variantBestPrice = getLowestInStockPrice(variant.prices)

              return (
                <Pressable key={variant.id} onPress={() => setSelectedVariantId(variant.id)}>
                  <View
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
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '900' }}>
                        {variant.label}
                      </Text>
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
                        {variant.prices.length} tracked store price{variant.prices.length === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '900' }}>
                      {formatCompactNaira(variantBestPrice)}
                    </Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        </SurfaceCard>
      ) : null}

      {marketplaceOffers.length > 0 ? (
        <MarketplaceOffersCard offers={marketplaceOffers} />
      ) : null}

      <Divider />

      <View style={{ gap: theme.spacing.md }}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
            Nearby phones to compare
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Closest price peers you may want to stack against this phone before you decide.
          </Text>
        </View>

        {nearbyPhonesQuery.isLoading ? (
          <LoadingState
            align="start"
            title="Finding nearby options..."
            message="Pulling phones in the same price neighborhood so comparison stays realistic."
          />
        ) : nearbyPhones.length > 0 ? (
          <View style={{ gap: theme.spacing.sm }}>
            {nearbyPhones.map((nearbyPhone) => {
              const nearbyPrice = getLowestPrice(nearbyPhone.prices)
              const isNearbyPhoneInTray = useCompareStore
                .getState()
                .isInTray(nearbyPhone.slug)
              const canAddNearbyPhone = !isTrayFull || isNearbyPhoneInTray

              return (
                <NearbyPhoneRow
                  key={nearbyPhone.slug}
                  phone={nearbyPhone}
                  price={nearbyPrice}
                  isInTray={isNearbyPhoneInTray}
                  canAddToTray={canAddNearbyPhone}
                  onOpen={() =>
                    router.push({
                      pathname: '/phones/[slug]',
                      params: { slug: nearbyPhone.slug },
                    })
                  }
                  stackActions={stackDetailActions}
                  onToggleCompare={() => {
                    if (isNearbyPhoneInTray) {
                      removePhone(nearbyPhone.slug)
                      return
                    }

                    addPhone(mapPhoneToComparePhone(nearbyPhone))
                  }}
                />
              )
            })}
          </View>
        ) : (
          <EmptyState
            align="start"
            eyebrow="No nearby peers yet"
            title="We did not find close price neighbors for this phone"
            message="Browse the wider catalog or let Assistant find alternatives that still fit this brief."
            actions={[
              {
                label: 'Browse phones',
                onPress: () => router.push('/phones'),
              },
              {
                label: 'Open Assistant',
                onPress: () =>
                  router.push({
                    pathname: '/assistant',
                    params: {
                      mode: 'agent',
                      prompt: `What are the best alternatives to ${phone.name}?`,
                    },
                  }),
                variant: 'ghost',
              },
            ]}
          />
        )}
      </View>

      <Divider />

      <View style={{ gap: theme.spacing.md }}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
            Next smart moves
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Keep this detail page from becoming a dead end. Use these paths to sanity-check timing, compare alternatives, and pressure-test this pick before you buy.
          </Text>
        </View>

        <DetailActionCard
          eyebrow="Timing verdict"
          title="Read the full buy or wait case"
          description="Open the expanded timing verdict if you want the deeper price read, risks, and purchase guidance."
          actionLabel="Open buy or wait"
          onPress={() => pushSlugRoute(router, '/buy-now-or-wait/[slug]', phone.slug)}
        />
        <DetailActionCard
          eyebrow="Longevity verdict"
          title="Check the still-worth-it case"
          description="Use the long-term verdict when age, repair outlook, or resale confidence matters to this decision."
          actionLabel="Open still worth it"
          onPress={() => pushSlugRoute(router, '/still-worth-it/[slug]', phone.slug)}
        />
        <DetailActionCard
          eyebrow="Used-market safety"
          title="Check the used-phone guide"
          description="Use seller questions, red flags, and inspection checks before paying for a used unit."
          actionLabel="Open used guide"
          onPress={() => pushSlugRoute(router, '/used/[slug]', phone.slug)}
        />
        <DetailActionCard
          eyebrow="Price intelligence"
          title="Open the full price history"
          description="See tracked Jumia and Slot movement before trusting a current price as a real deal."
          actionLabel="Open price history"
          onPress={() => pushSlugRoute(router, '/price-history/[slug]', phone.slug)}
        />
        <DetailActionCard
          eyebrow="Head to head"
          title="Compare this phone against another option"
          description="If you already have a serious alternative, move into Compare and pressure-test the two side by side."
          actionLabel="Compare phones"
          onPress={() =>
            router.push({
              pathname: '/compare',
              params: compareTargetParams,
            })
          }
        />
        <DetailActionCard
          eyebrow="Market pulse"
          title="Ask the AI agent for today's alternatives"
          description="A nearby phone may be a stronger buy right now, so ask Decide to scan alternatives before you lock in."
          actionLabel="Ask AI agent"
          onPress={() =>
            router.push({
              pathname: '/assistant',
              params: {
                mode: 'agent',
                prompt: `What are the best alternatives to ${phone.name}?`,
              },
            })
          }
        />
      </View>

      <Divider />

      <View style={{ gap: theme.spacing.md }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          Decide Scores
        </Text>
        <SurfaceCard style={{ gap: theme.spacing.md }}>
          <ScoreBarGroup
            scores={{
              battery: phone.score_battery,
              camera: phone.score_camera,
              performance: phone.score_performance,
              build: phone.score_build,
            }}
          />
          <View
            style={{
              paddingTop: theme.spacing.sm,
              borderTopWidth: 1,
              borderTopColor: theme.colors.stroke,
              flexDirection: 'row',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>Value score</Text>
            <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
              {phone.score_value}/10
            </Text>
          </View>
        </SurfaceCard>
      </View>

      <Divider />

      <View style={{ gap: theme.spacing.md }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          Full Specifications
        </Text>
        <PhoneSpecSheet phone={phone} />
      </View>

      <Divider />

      <PhoneReviewsParitySection
        phoneId={phone.id}
        phoneName={phone.name}
        phoneSlug={phone.slug}
      />
    </AppScreen>
  )
}
