import { Image, Text, View } from 'react-native'

import { theme } from '@/constants/theme'

interface PhoneThumbnailProps {
  imageUrl: string | null
  name: string
  size?: number
  featured?: boolean
}

export const PhoneThumbnail = ({
  imageUrl,
  name,
  size = 96,
  featured = false,
}: PhoneThumbnailProps) => {
  const hasRealImage = Boolean(imageUrl && !imageUrl.includes('placeholder'))

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radii.xl,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        backgroundColor: featured ? theme.colors.accentSubtle : theme.colors.surface,
        overflow: 'hidden',
      }}
    >
      {hasRealImage ? (
        <Image
          source={{ uri: imageUrl ?? undefined }}
          style={{ width: size * 0.76, height: size * 0.76 }}
          resizeMode="contain"
          accessibilityLabel={name}
        />
      ) : (
        <View
          style={{
            width: size * 0.76,
            height: size * 0.76,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radii.lg,
            backgroundColor: theme.colors.surfaceHigh,
          }}
        >
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: Math.max(11, size * 0.12),
              fontWeight: '700',
            }}
          >
            Phone
          </Text>
        </View>
      )}
    </View>
  )
}
