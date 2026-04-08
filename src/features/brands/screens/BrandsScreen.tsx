import { Link, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Pressable, Text, View } from 'react-native'

import { getBrands } from '@/api/brands'
import { BrandMark } from '@/components/brand/BrandMark'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppScreen } from '@/components/screen/AppScreen'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { Brand } from '@/types/domain'

const BrandSection = ({
  title,
  brands,
}: {
  title: string
  brands: Brand[]
}) => {
  if (brands.length === 0) return null

  return (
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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {brands.map((brand) => (
          <Link
            key={brand.slug}
            href={{
              pathname: '/phones',
              params: {
                brand: brand.slug,
                os_type: brand.os_type,
              },
            }}
            asChild
          >
            <Pressable style={{ width: '47%' }}>
              {({ pressed }) => (
                <SurfaceCard
                  style={{
                    gap: theme.spacing.sm,
                    alignItems: 'center',
                    minHeight: 138,
                    justifyContent: 'center',
                    opacity: pressed ? 0.96 : 1,
                    backgroundColor: pressed ? theme.colors.surfaceHigh : theme.colors.surface,
                  }}
                >
                  <BrandMark name={brand.name} size={52} />
                  <Text
                    style={{
                      color: theme.colors.ink,
                      fontSize: 15,
                      fontWeight: '700',
                      textAlign: 'center',
                    }}
                  >
                    {brand.name}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.inkMuted,
                      fontSize: 12,
                      textAlign: 'center',
                    }}
                  >
                    Open filtered browse
                  </Text>
                </SurfaceCard>
              )}
            </Pressable>
          </Link>
        ))}
      </View>
    </View>
  )
}

export const BrandsScreen = () => {
  const router = useRouter()
  const brandsQuery = useQuery({
    queryKey: ['brands-catalog'],
    queryFn: () => getBrands(),
  })

  const brands = brandsQuery.data ?? []
  const androidBrands = brands.filter((brand) => brand.os_type === 'android')
  const iosBrands = brands.filter((brand) => brand.os_type === 'ios')

  return (
    <AppScreen
      title="Brands"
      subtitle="Browse phones by brand, then jump straight into the same filtered phone catalog the web app uses."
    >
      {brandsQuery.isLoading ? (
        <LoadingState
          title="Loading brands..."
          message="Pulling the active Decide brand catalog."
        />
      ) : brandsQuery.isError ? (
        <ErrorState
          title="Could not load brands"
          message={(brandsQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => void brandsQuery.refetch(),
            },
          ]}
        />
      ) : brands.length === 0 ? (
        <EmptyState
          title="No brands available yet"
          message="The brand catalog is empty right now. You can still browse phones directly."
          actions={[
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
            },
          ]}
        />
      ) : (
        <>
          <BrandSection title="Android" brands={androidBrands} />
          <BrandSection title="iPhone" brands={iosBrands} />
        </>
      )}
    </AppScreen>
  )
}
