import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'

import { getPhoneBySlug } from '@/api/phones'
import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

export const PhoneDetailScreen = () => {
  const params = useLocalSearchParams<{ slug: string }>()
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug

  const phoneQuery = useQuery({
    queryKey: ['phone-detail', slug],
    queryFn: () => getPhoneBySlug(slug!),
    enabled: Boolean(slug),
  })

  if (!slug) {
    return (
      <AppScreen title="Phone detail" subtitle="Missing slug for the phone detail route.">
        <Text style={{ color: theme.colors.warning }}>
          Open this screen from a real phone card.
        </Text>
      </AppScreen>
    )
  }

  return (
    <AppScreen
      title={phoneQuery.data?.name ?? 'Phone detail'}
      subtitle={
        phoneQuery.data
          ? `${phoneQuery.data.brand_name} • ${phoneQuery.data.os_type.toUpperCase()}`
          : 'Loading phone detail from your Decide API.'
      }
    >
      {phoneQuery.isLoading ? (
        <Text style={{ color: theme.colors.inkSoft }}>Loading phone details...</Text>
      ) : phoneQuery.isError ? (
        <Text style={{ color: theme.colors.warning }}>
          {(phoneQuery.error as Error).message}
        </Text>
      ) : phoneQuery.data ? (
        <>
          <View
            style={{
              padding: theme.spacing.lg,
              borderRadius: theme.radii.card,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              gap: theme.spacing.sm,
            }}
          >
            <Text style={{ fontSize: 28, fontWeight: '700', color: theme.colors.ink }}>
              {phoneQuery.data.name}
            </Text>
            <Text style={{ color: theme.colors.accentDeep, fontSize: 16, fontWeight: '700' }}>
              {phoneQuery.data.prices.length > 0
                ? formatCompactNaira(
                    Math.min(...phoneQuery.data.prices.map((price) => price.price_ngn))
                  )
                : 'No live price tracked'}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
              {phoneQuery.data.local_support_note ||
                phoneQuery.data.gray_market_note ||
                'Detailed market notes and score breakdown from your Decide catalog.'}
            </Text>
          </View>

          <View style={{ gap: theme.spacing.sm }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
              Scores
            </Text>
            {[
              ['Battery', phoneQuery.data.score_battery],
              ['Camera', phoneQuery.data.score_camera],
              ['Performance', phoneQuery.data.score_performance],
              ['Build', phoneQuery.data.score_build],
              ['Value', phoneQuery.data.score_value],
            ].map(([label, value]) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.stroke,
                }}
              >
                <Text style={{ color: theme.colors.ink }}>{label}</Text>
                <Text style={{ color: theme.colors.inkSoft }}>{value}/10</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: theme.spacing.sm }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
              Current prices
            </Text>
            {phoneQuery.data.prices.map((price) => (
              <View
                key={`${price.store}-${price.scraped_at}`}
                style={{
                  padding: theme.spacing.md,
                  borderRadius: theme.radii.card,
                  backgroundColor: theme.colors.surface,
                  borderWidth: 1,
                  borderColor: theme.colors.stroke,
                  gap: 4,
                }}
              >
                <Text style={{ fontWeight: '700', color: theme.colors.ink }}>
                  {price.store.toUpperCase()} • {formatFullNaira(price.price_ngn)}
                </Text>
                <Text style={{ color: theme.colors.inkSoft }}>
                  {price.in_stock ? 'In stock' : 'Out of stock'}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </AppScreen>
  )
}
