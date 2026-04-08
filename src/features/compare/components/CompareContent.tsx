import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Text, View } from 'react-native'

import { comparePhones } from '@/api/compare'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { InlinePill } from '@/components/ui/InlinePill'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { STORE_LABELS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

const CompareSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ gap: theme.spacing.sm }}>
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
    {children}
  </View>
)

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
    <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>{title}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <PhoneThumbnail imageUrl={imageUrl} name={name} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{brandName}</Text>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>{name}</Text>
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
    <InlinePill
      label={winner === 'tie' ? 'Very close overall' : `${winner} leads overall`}
      tone="accent"
    />
  )
}

export const CompareContent = () => {
  const comparePhonesInTray = useCompareStore((state) => state.phones)
  const [phoneA, phoneB] = comparePhonesInTray

  const queryEnabled = Boolean(phoneA?.slug && phoneB?.slug)
  const compareQuery = useQuery({
    queryKey: ['compare-phones', phoneA?.slug, phoneB?.slug],
    queryFn: () =>
      comparePhones({
        slug_a: phoneA!.slug,
        slug_b: phoneB!.slug,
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
        </SurfaceCard>
      </AppScreen>
    )
  }

  return (
    <AppScreen
      eyebrow="Side-by-side"
      title="Compare"
      subtitle={`${phoneA?.name ?? ''} vs ${phoneB?.name ?? ''}`}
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
        <SurfaceCard style={{ gap: theme.spacing.xs, borderColor: '#FECACA', backgroundColor: theme.colors.errorSubtle }}>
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
            <PhoneCompareCard
              title="Phone B"
              name={compareQuery.data.phone_b.name}
              brandName={compareQuery.data.phone_b.brand_name}
              imageUrl={compareQuery.data.phone_b.image_url}
              lowestPrice={cheapestB}
            />
          </View>

          <CompareSection title="Decide Scores">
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

          <CompareSection title="Prices">
            <SurfaceCard style={{ gap: theme.spacing.md }}>
              <View style={{ gap: theme.spacing.xs }}>
                <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
                  {compareQuery.data.phone_a.name}
                </Text>
                {compareQuery.data.phone_a.prices.map((price) => (
                  <View
                    key={`a-${price.store}-${price.scraped_at}`}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}
                  >
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
                      {STORE_LABELS[price.store] ?? price.store}
                    </Text>
                    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                      {formatFullNaira(price.price_ngn)}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={{ height: 1, backgroundColor: theme.colors.stroke }} />

              <View style={{ gap: theme.spacing.xs }}>
                <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
                  {compareQuery.data.phone_b.name}
                </Text>
                {compareQuery.data.phone_b.prices.map((price) => (
                  <View
                    key={`b-${price.store}-${price.scraped_at}`}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}
                  >
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
                      {STORE_LABELS[price.store] ?? price.store}
                    </Text>
                    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                      {formatFullNaira(price.price_ngn)}
                    </Text>
                  </View>
                ))}
              </View>
            </SurfaceCard>
          </CompareSection>

          <CompareSection title="Specifications">
            <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
              {compareQuery.data.rows.map((row, index) => (
                <View
                  key={row.label}
                  style={{
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: theme.colors.stroke,
                    gap: 6,
                    backgroundColor: row.is_priority_row ? theme.colors.accentSubtle : theme.colors.surface,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
                    <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                      {row.label}
                    </Text>
                    {row.winner ? (
                      <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
                        {row.winner === 'a' ? 'Phone A wins' : row.winner === 'b' ? 'Phone B wins' : 'Tie'}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                    A: {String(row.phone_a_value ?? '—')}
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                    B: {String(row.phone_b_value ?? '—')}
                  </Text>
                </View>
              ))}
            </SurfaceCard>
          </CompareSection>
        </View>
      ) : null}
    </AppScreen>
  )
}
