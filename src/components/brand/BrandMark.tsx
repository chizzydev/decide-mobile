import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'

export const BrandMark = ({
  name,
  size = 48,
}: {
  name: string
  size?: number
}) => {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase())
    .join('')
    .slice(0, 2)

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.accentSubtle,
        borderWidth: 1,
        borderColor: '#B2F5EA',
      }}
    >
      <Text
        style={{
          color: theme.colors.accentBrand,
          fontSize: Math.max(14, size * 0.32),
          fontWeight: '800',
        }}
      >
        {initials || '?'}
      </Text>
    </View>
  )
}
