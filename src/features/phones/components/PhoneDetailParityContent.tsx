import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Linking, Pressable, Text, View, useWindowDimensions } from 'react-native'

import { getPhoneBySlug, getPhones } from '@/api/phones'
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
import { ComparePhone, PhoneSummary } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

const Divider = () => (
  <View
    style={{
      height: 1,
      backgroundColor: theme.colors.stroke,
    }}
  />
)

const PriceCard = ({
  store,
  price,
  inStock,
  url,
  scrapedAt,
}: {
  store: string
  price: number
  inStock: boolean
  url: string | null
  scrapedAt: string
}) => (
  <SurfaceCard style={{ gap: theme.spacing.xs }}>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
      }}
    >
      <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
        {store.toUpperCase()}
      </Text>
      <Text style={{ color: theme.colors.inkMuted, fontSize: 11, fontWeight: '700' }}>
        Checked{' '}
        {new Date(scrapedAt).toLocaleDateString('en-NG', {
          day: 'numeric',
          month: 'short',
        })}
      </Text>
    </View>
    <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>
      {formatFullNaira(price)}
    </Text>
    <Text style={{ color: inStock ? theme.colors.success : theme.colors.warning, fontSize: 12, fontWeight: '700' }}>
      {inStock ? 'In stock' : 'Out of stock'}
    </Text>
    {url ? (
      <Pressable onPress={() => void Linking.openURL(url)}>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
          Open store
        </Text>
      </Pressable>
    ) : null}
  </SurfaceCard>
)

const getLowestPrice = (
  prices: Array<{ price_ngn: number; in_stock?: boolean }>
): number | null => {
  const validPrices = prices.filter((price) => price.price_ngn > 0)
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

  const phoneQuery = useQuery({
    queryKey: ['phone-detail', slug],
    queryFn: () => getPhoneBySlug(slug!),
    enabled: Boolean(slug),
  })

  const lowestInStockPrice = useMemo(() => {
    const prices = phoneQuery.data?.prices ?? []
    return prices
      .filter((price) => price.in_stock && price.price_ngn > 0)
      .sort((a, b) => a.price_ngn - b.price_ngn)[0]?.price_ngn ?? null
  }, [phoneQuery.data])

  const phoneData = phoneQuery.data ?? null
  const referencePrice = lowestInStockPrice ?? getLowestPrice(phoneData?.prices ?? [])
  const currentPhoneCompare = phoneData ? mapPhoneToComparePhone(phoneData) : null
  const compareSlots = getFilledSlots()

  const isCurrentPhoneInTray = useCompareStore((state) =>
    phoneData ? state.isInTray(phoneData.slug) : false
  )

  const nearbyPhonesQuery = useQuery({
    queryKey: ['phone-detail-nearby', phoneData?.slug, phoneData?.os_type, referencePrice],
    queryFn: () =>
      getPhones({
        limit: 8,
        os_type: phoneData!.os_type,
        min_price: referencePrice
          ? Math.max(20_000, Math.floor(referencePrice * 0.72))
          : undefined,
        max_price: referencePrice ? Math.ceil(referencePrice * 1.28) : undefined,
      }),
    enabled: Boolean(phoneData),
  })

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

          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '800' }}>
              {formatCompactNaira(lowestInStockPrice ?? phone.prices[0]?.price_ngn ?? null)}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Verified live prices from tracked stores like Jumia and Slot. Listings may still vary by variant, seller, or location.
            </Text>
          </View>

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
                redirectTo={`/phones/${phone.slug}`}
                lowestPrice={lowestInStockPrice}
                buttonLabel="Price alert"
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
          Current prices
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          Live retailer checks, ordered for quick scanning so you can see where the safest active price is sitting right now.
        </Text>
        {phone.prices.length > 0 ? (
          <View style={{ gap: theme.spacing.sm }}>
            {phone.prices.map((price) => (
              <PriceCard
                key={`${price.store}-${price.scraped_at}`}
                store={price.store}
                price={price.price_ngn}
                inStock={price.in_stock}
                url={price.url}
                scrapedAt={price.scraped_at}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            align="start"
            eyebrow="No live prices yet"
            title="Retailer prices have not been synced for this phone"
            message="This phone is in the catalog, but tracked store prices have not landed yet."
          />
        )}
      </View>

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

      <MustCheckPanel
        osType={phone.os_type}
        brandName={phone.brand_name}
        phoneName={phone.name}
      />

      <Divider />

      <PhoneReviewsParitySection
        phoneId={phone.id}
        phoneName={phone.name}
        phoneSlug={phone.slug}
      />
    </AppScreen>
  )
}
