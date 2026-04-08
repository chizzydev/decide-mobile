import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'

interface InlinePillProps {
  label: string
  tone?: 'neutral' | 'accent' | 'muted'
}

export const InlinePill = ({ label, tone = 'neutral' }: InlinePillProps) => {
  const backgroundColor =
    tone === 'accent'
      ? theme.colors.accentSubtle
      : tone === 'muted'
        ? theme.colors.surfaceHigh
        : theme.colors.surface

  const borderColor =
    tone === 'accent' ? '#99F6E4' : theme.colors.stroke

  const textColor =
    tone === 'accent' ? theme.colors.accentBrand : theme.colors.inkSoft

  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: theme.radii.pill,
        borderWidth: 1,
        borderColor,
        backgroundColor,
      }}
    >
      <Text
        style={{
          color: textColor,
          fontSize: 12,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </View>
  )
}
