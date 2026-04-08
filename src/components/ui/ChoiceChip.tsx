import { Pressable, Text, TextStyle } from 'react-native'

import { theme } from '@/constants/theme'

interface ChoiceChipProps {
  label: string
  active?: boolean
  onPress?: () => void
  style?: TextStyle
}

export const ChoiceChip = ({
  label,
  active = false,
  onPress,
  style,
}: ChoiceChipProps) => {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}>
      {({ pressed }) => (
        <Text
          style={[
            {
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: theme.radii.pill,
              borderWidth: 1,
              borderColor: active ? theme.colors.accentBrand : theme.colors.stroke,
              backgroundColor: active ? theme.colors.accentSubtle : theme.colors.surface,
              color: active ? theme.colors.accentBrand : theme.colors.inkSoft,
              fontSize: 12,
              fontWeight: '700',
              overflow: 'hidden',
              opacity: pressed ? 0.92 : 1,
            },
            style,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}
