import { Link, useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Pressable, Text, View } from 'react-native'

import { getBrandBySlug } from '@/api/brands'
import { getPhones } from '@/api/phones'
import { BrandMark } from '@/components/brand/BrandMark'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { formatCompactNaira } from '@/utils/formatNaira'

export const BrandDetailScreen = () => {
  const router = useRouter()
  const params = useLocalSearchParams<{ brand: string }>()
  const brandSlug = Array.isArray(params.brand) ? params.brand[0] : params.brand

  const brandQuery = useQuery({
    queryKey: ['brand-detail', brandSlug],
    queryFn: () => getBrandBySlug(brandSlug!),
    enabled: Boolean(brandSlug),
  })

  const phonesQuery = useQuery({
    queryKey: ['brand-phone-preview', brandSlug],
    queryFn: () => getPhones({ brand_slug: brandSlug, limit: 4, offset: 0 }),
    enabled: Boolean(brandSlug),
  })

  if (!brandSlug) {
    return (
      <AppScreen title="Brand" subtitle="Brand route">
        <EmptyState
          title="This brand link is incomplete"
          message="Open the brand route from the Brands catalog so Decide can load the right filter."
          actions={[
            {
              label: 'Open brands',
              onPress: () => router.push('/brands'),
            },
          ]}
          tone="warning"
        />
      </AppScreen>
    )
  }

  if (brandQuery.isLoading) {
    return (
      <AppScreen title="Brand" subtitle="Loading brand detail">
        <LoadingState
          title="Loading brand..."
          message="Pulling the selected brand and a small preview from the Decide catalog."
        />
      </AppScreen>
    )
  }

  if (brandQuery.isError || !brandQuery.data) {
    return (
      <AppScreen title="Brand" subtitle="We could not load this brand">
        <ErrorState
          title="Could not load this brand"
          message={(brandQuery.error as Error)?.message ?? 'Try reopening the Brands screen.'}
          actions={[
            {
              label: 'Open brands',
              onPress: () => router.push('/brands'),
            },
          ]}
        />
      </AppScreen>
    )
  }

  const brand = brandQuery.data
  const previewPhones = phonesQuery.data ?? []

  return (
    <AppScreen
      eyebrow="Brand"
      title={brand.name}
      subtitle={`Browse ${brand.os_type === 'ios' ? 'iPhone' : 'Android'} phones from ${brand.name}.`}
    >
      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
          <BrandMark name={brand.name} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
              {brand.name}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              This route is the native bridge into the same filtered browse flow the web brand cards use.
            </Text>
          </View>
        </View>
        <AppButton
          fullWidth
          onPress={() =>
            router.push({
              pathname: '/phones',
              params: {
                brand: brand.slug,
                os_type: brand.os_type,
              },
            })
          }
        >
          Browse {brand.name} phones
        </AppButton>
      </SurfaceCard>

      {phonesQuery.isLoading ? (
        <LoadingState
          title="Loading brand preview..."
          message="Pulling a few phones so this route feels connected to the live catalog."
        />
      ) : phonesQuery.isError ? (
        <ErrorState
          title="Could not load brand preview"
          message={(phonesQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => void phonesQuery.refetch(),
            },
          ]}
        />
      ) : previewPhones.length > 0 ? (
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
            Preview phones
          </Text>
          {previewPhones.map((phone) => {
            const lowestPrice =
              phone.prices.length > 0
                ? Math.min(...phone.prices.map((price) => price.price_ngn))
                : null

            return (
              <Link
                key={phone.slug}
                href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }}
                asChild
              >
                <Pressable>
                  {({ pressed }) => (
                    <SurfaceCard
                      style={{
                        gap: theme.spacing.sm,
                        opacity: pressed ? 0.96 : 1,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                        <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={52} />
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>
                            {phone.name}
                          </Text>
                          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                            {formatCompactNaira(lowestPrice)}
                          </Text>
                        </View>
                      </View>
                    </SurfaceCard>
                  )}
                </Pressable>
              </Link>
            )
          })}
        </View>
      ) : (
        <EmptyState
          title={`No ${brand.name} phones found yet`}
          message="This brand is active, but no browseable phones came back from the current catalog query."
          actions={[
            {
              label: 'Open brands',
              onPress: () => router.push('/brands'),
            },
          ]}
        />
      )}
    </AppScreen>
  )
}
