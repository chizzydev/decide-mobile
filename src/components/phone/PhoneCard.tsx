import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { theme } from '@/constants/theme'
import { PhoneSummary } from '@/types/domain'
import { formatCompactNaira } from '@/utils/formatNaira'

interface PhoneCardProps {
  phone: PhoneSummary & { lowest_price_ngn?: number | null }
  caption?: string
}

export const PhoneCard = ({ phone, caption }: PhoneCardProps) => {
  const lowestPrice =
    phone.lowest_price_ngn ??
    (phone.prices && phone.prices.length > 0
      ? Math.min(...phone.prices.map((price) => price.price_ngn))
      : null)

  return (
    <Link href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }} asChild>
      <Pressable
        style={({ pressed }) => ({
          padding: theme.spacing.md,
          borderRadius: theme.radii.card,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          opacity: pressed ? 0.92 : 1,
          gap: theme.spacing.sm,
        })}
      >
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: theme.colors.ink }}>
            {phone.name}
          </Text>
          <Text style={{ fontSize: 13, color: theme.colors.inkSoft }}>
            {phone.brand_name} • {phone.os_type.toUpperCase()}
          </Text>
        </View>

        <Text style={{ fontSize: 17, fontWeight: '700', color: theme.colors.accentDeep }}>
          {formatCompactNaira(lowestPrice)}
        </Text>

        {caption ? (
          <Text style={{ fontSize: 14, lineHeight: 20, color: theme.colors.inkSoft }}>
            {caption}
          </Text>
        ) : null}

        {phone.tags && phone.tags.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {phone.tags.slice(0, 3).map((tag) => (
              <View
                key={tag}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: theme.radii.pill,
                  backgroundColor: theme.colors.surfaceMuted,
                }}
              >
                <Text style={{ fontSize: 12, color: theme.colors.ink }}>
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
    </Link>
  )
}
