import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'

import { getPhones } from '@/api/phones'
import { getBrands } from '@/api/brands'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { CatalogParityPhoneCard } from '@/components/phone/CatalogParityPhoneCard'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { SearchField } from '@/components/ui/SearchField'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { ANDROID_BRANDS, BUDGET_TIERS } from '@/constants/assistant'

const CATALOG_PAGE_SIZE = 30

const FilterLabel = ({ children }: { children: string }) => (
  <Text
    style={{
      color: theme.colors.ink,
      fontSize: 14,
      fontWeight: '700',
    }}
  >
    {children}
  </Text>
)

const BrowseHelperCard = ({
  stackBrowseActions,
  onOpenAssistant,
  onOpenAnalyze,
}: {
  stackBrowseActions: boolean
  onOpenAssistant: () => void
  onOpenAnalyze: () => void
}) => (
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
        Need help deciding?
      </Text>
      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
        Move between Browse, Assistant, and Analyze without losing the Decide flow
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        Browse if you want to explore the catalog. Open Assistant if you want Decide to narrow the market for you, or Analyze if you already have one phone in mind.
      </Text>
    </View>
    <View
      style={{
        flexDirection: stackBrowseActions ? 'column' : 'row',
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1 }}>
        <AppButton fullWidth variant="secondary" onPress={onOpenAssistant}>
          Open Assistant
        </AppButton>
      </View>
      <View style={{ flex: 1 }}>
        <AppButton fullWidth variant="ghost" onPress={onOpenAnalyze}>
          Analyze a phone
        </AppButton>
      </View>
    </View>
  </SurfaceCard>
)

export const PhonesContent = () => {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const params = useLocalSearchParams<{
    brand?: string
    os_type?: string
    search?: string
  }>()
  const requestedBrand = Array.isArray(params.brand) ? params.brand[0] : params.brand
  const requestedOsType = Array.isArray(params.os_type) ? params.os_type[0] : params.os_type
  const requestedSearch = Array.isArray(params.search) ? params.search[0] : params.search
  const [query, setQuery] = useState('')
  const [osType, setOsType] = useState<'android' | 'ios' | undefined>()
  const [brandSlug, setBrandSlug] = useState<string | undefined>()
  const [maxPrice, setMaxPrice] = useState<number | undefined>()
  const hasActiveFilters = Boolean(query || osType || brandSlug || maxPrice)
  const stackBrowseActions = width < 390

  useEffect(() => {
    if (!requestedBrand && !requestedOsType && !requestedSearch) return

    setQuery(requestedSearch ?? '')

    if (requestedOsType === 'ios') {
      setOsType('ios')
      setBrandSlug(undefined)
      return
    }

    if (requestedOsType === 'android') {
      setOsType('android')
    }

    if (requestedBrand) {
      setBrandSlug(requestedBrand)
    }
  }, [requestedBrand, requestedOsType, requestedSearch])

  const phonesQuery = useInfiniteQuery({
    queryKey: ['browse-phones', query, osType, brandSlug, maxPrice],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getPhones({
        limit: CATALOG_PAGE_SIZE,
        offset: pageParam,
        search: query.trim() || undefined,
        os_type: osType,
        brand_slug: osType === 'ios' ? undefined : brandSlug,
        max_price: maxPrice,
      }),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === CATALOG_PAGE_SIZE ? allPages.length * CATALOG_PAGE_SIZE : undefined,
  })
  const androidBrandsQuery = useQuery({
    queryKey: ['browse-android-brands'],
    queryFn: () => getBrands('android'),
    staleTime: 5 * 60 * 1000,
  })
  const androidBrands = useMemo(() => {
    const catalogBrands =
      androidBrandsQuery.data
        ?.filter((brand) => brand.is_active)
        .map((brand) => ({ slug: brand.slug, label: brand.name }))
        .sort((brandA, brandB) => brandA.label.localeCompare(brandB.label)) ?? []

    return catalogBrands.length > 0 ? catalogBrands : ANDROID_BRANDS
  }, [androidBrandsQuery.data])

  const phones = useMemo(() => phonesQuery.data?.pages.flat() ?? [], [phonesQuery.data])

  const countText =
    phones.length > 0
      ? `${phones.length} phone${phones.length === 1 ? '' : 's'} loaded in Nigeria`
      : 'All phones available in Nigeria'

  return (
    <AppScreen
      eyebrow="Browse phones"
      title="Browse Phones"
      subtitle={countText}
    >
      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
            Filter the catalog
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            This is the same browse flow as the web app, adapted into one mobile filter block.
          </Text>
        </View>

        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search phones..."
        />

        <View style={{ gap: theme.spacing.sm }}>
          <FilterLabel>Operating system</FilterLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            <ChoiceChip
              label="All OS"
              active={!osType}
              onPress={() => {
                setOsType(undefined)
                setBrandSlug(undefined)
              }}
            />
            <ChoiceChip label="Android" active={osType === 'android'} onPress={() => setOsType('android')} />
            <ChoiceChip
              label="iPhone"
              active={osType === 'ios'}
              onPress={() => {
                setOsType('ios')
                setBrandSlug(undefined)
              }}
            />
          </View>
        </View>

        {osType !== 'ios' ? (
          <View style={{ gap: theme.spacing.sm }}>
            <FilterLabel>Brand</FilterLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
              <ChoiceChip label="All brands" active={!brandSlug} onPress={() => setBrandSlug(undefined)} />
              {androidBrands.map((brand) => (
                <ChoiceChip
                  key={brand.slug}
                  label={brand.label}
                  active={brandSlug === brand.slug}
                  onPress={() => setBrandSlug(brand.slug)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ gap: theme.spacing.sm }}>
          <FilterLabel>Budget</FilterLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            <ChoiceChip label="All budgets" active={!maxPrice} onPress={() => setMaxPrice(undefined)} />
            {BUDGET_TIERS.slice(0, 4).map((tier) => (
              <ChoiceChip
                key={tier.label}
                label={tier.range}
                active={maxPrice === tier.max}
                onPress={() => setMaxPrice(tier.max)}
              />
            ))}
          </View>
        </View>

        {(query || osType || brandSlug || maxPrice) ? (
          <Pressable
            onPress={() => {
              setQuery('')
              setOsType(undefined)
              setBrandSlug(undefined)
              setMaxPrice(undefined)
            }}
          >
            <Text
              style={{
                color: theme.colors.accentBrand,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Clear filters
            </Text>
          </Pressable>
        ) : null}
      </SurfaceCard>

      {phonesQuery.isLoading ? (
        <LoadingState
          title="Loading phones..."
          message="Pulling the live Decide catalog and current Nigeria pricing."
        />
      ) : phonesQuery.isError ? (
        <ErrorState
          title="Could not load phones"
          message="Please check the Decide API connection and try again."
          actions={[
            {
              label: 'Try again',
              onPress: () => void phonesQuery.refetch(),
            },
            {
              label: 'Open Assistant',
              onPress: () => router.push('/assistant'),
              variant: 'ghost',
            },
          ]}
        />
      ) : phones.length > 0 ? (
        <View style={{ gap: theme.spacing.md }}>
          {phones.map((phone) => (
            <CatalogParityPhoneCard key={phone.id} phone={phone} />
          ))}
          {phonesQuery.hasNextPage ? (
            <SurfaceCard style={{ gap: theme.spacing.sm, backgroundColor: theme.colors.surfaceHigh }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                More phones match these filters
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                Loading the catalog in pages keeps Browse smooth while still letting you work through every phone.
              </Text>
              <AppButton
                fullWidth
                variant="secondary"
                loading={phonesQuery.isFetchingNextPage}
                onPress={() => void phonesQuery.fetchNextPage()}
              >
                Load more phones
              </AppButton>
            </SurfaceCard>
          ) : null}
          <BrowseHelperCard
            stackBrowseActions={stackBrowseActions}
            onOpenAssistant={() => router.push('/assistant')}
            onOpenAnalyze={() => router.push('/analyze')}
          />
        </View>
      ) : (
        <EmptyState
          eyebrow="No phones found"
          title="Nothing matched this current filter set"
          message="Try adjusting or clearing filters, or let Assistant narrow the market from your brief instead."
          actions={
            hasActiveFilters
              ? [
                  {
                    label: 'Clear filters',
                    onPress: () => {
                      setQuery('')
                      setOsType(undefined)
                      setBrandSlug(undefined)
                      setMaxPrice(undefined)
                    },
                  },
                  {
                    label: 'Open Assistant',
                    onPress: () => router.push('/assistant'),
                    variant: 'ghost',
                  },
                ]
              : [
                  {
                    label: 'Open Assistant',
                    onPress: () => router.push('/assistant'),
                  },
                ]
          }
        />
      )}
    </AppScreen>
  )
}
