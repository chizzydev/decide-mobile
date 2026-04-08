import { ReactNode, useMemo } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Text, View, useWindowDimensions } from 'react-native'

import { comparePhones } from '@/api/compare'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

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

const winnerLabel = (winner: string | null) => {
  if (winner === 'a') return 'Phone A leads here'
  if (winner === 'b') return 'Phone B leads here'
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

const WinnerBadge = ({ winner }: { winner: string | null }) => {
  if (!winner) return null

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.xs,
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
        Overall read
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
        {winner === 'tie' ? 'Very close overall' : `${winner} leads overall`}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        Decide is comparing current prices, score breakdowns, and specification rows side by side.
      </Text>
    </SurfaceCard>
  )
}

const PricesCard = ({
  title,
  prices,
}: {
  title: string
  prices: Array<{ store: string; price_ngn: number; scraped_at: string }>
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <View style={{ gap: 2 }}>
      <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>{title}</Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
        Current tracked store prices
      </Text>
    </View>
    {prices.length > 0 ? (
      prices.map((price) => (
        <View
          key={`${title}-${price.store}-${price.scraped_at}`}
          style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}
        >
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
            {STORE_LABELS[price.store] ?? price.store}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
            {formatFullNaira(price.price_ngn)}
          </Text>
        </View>
      ))
    ) : (
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        No tracked prices yet.
      </Text>
    )}
  </SurfaceCard>
)

export const CompareParityContent = () => {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const params = useLocalSearchParams<{ slug_a?: string | string[]; slug_b?: string | string[] }>()
  const comparePhonesInTray = useCompareStore((state) => state.phones)
  const [phoneA, phoneB] = comparePhonesInTray
  const routeSlugA = Array.isArray(params.slug_a) ? params.slug_a[0] : params.slug_a
  const routeSlugB = Array.isArray(params.slug_b) ? params.slug_b[0] : params.slug_b
  const compareSlugA = phoneA?.slug ?? routeSlugA
  const compareSlugB = phoneB?.slug ?? routeSlugB
  const stackSpecValues = width < 390

  const queryEnabled = Boolean(compareSlugA && compareSlugB)
  const compareQuery = useQuery({
    queryKey: ['compare-phones', compareSlugA, compareSlugB],
    queryFn: () =>
      comparePhones({
        slug_a: compareSlugA!,
        slug_b: compareSlugB!,
      }),
    enabled: queryEnabled,
  })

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
        eyebrow="Compare phones"
        title="Compare"
        subtitle="Add phones to your compare tray from Browse or Advisor, then open Compare to view them side by side."
      >
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>
            Compare two phones
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            Your compare tray is empty or only has one phone right now.
          </Text>
          <AppButton variant="secondary" fullWidth onPress={() => router.push('/phones')}>
            Browse phones
          </AppButton>
        </SurfaceCard>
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
          <WinnerBadge winner={compareQuery.data.overall_winner} />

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
            subtitle="Tracked retailer pricing for each phone right now."
          >
            <PricesCard title={compareQuery.data.phone_a.name} prices={compareQuery.data.phone_a.prices} />
            <PricesCard title={compareQuery.data.phone_b.name} prices={compareQuery.data.phone_b.prices} />
          </CompareSection>

          <CompareSection
            title="Specifications"
            subtitle="Priority rows matter more to Decide's recommendation logic and are highlighted below."
          >
            <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
              {compareQuery.data.rows.map((row, index) => (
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
                      {winnerLabel(row.winner) ? (
                        <InlinePill label={winnerLabel(row.winner)!} tone="muted" />
                      ) : null}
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
              ))}
            </SurfaceCard>
          </CompareSection>
        </View>
      ) : null}
    </AppScreen>
  )
}

