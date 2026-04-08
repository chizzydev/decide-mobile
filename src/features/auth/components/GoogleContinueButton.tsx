import { Pressable, Text, View } from 'react-native'

import { theme } from '@/constants/theme'

interface GoogleContinueButtonProps {
  helperText?: string
  disabled?: boolean
  loading?: boolean
  onPress?: () => void
}

const dotColors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853']

export const GoogleContinueButton = ({
  helperText,
  disabled = false,
  loading = false,
  onPress,
}: GoogleContinueButtonProps) => {
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled || loading}
        onPress={onPress}
        style={{
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 10,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          backgroundColor: theme.colors.surface,
          opacity: disabled ? 0.72 : 1,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {dotColors.map((color) => (
            <View
              key={color}
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                backgroundColor: color,
              }}
            />
          ))}
        </View>
        <Text
          style={{
            fontSize: 14,
            fontWeight: '600',
            color: theme.colors.ink,
          }}
        >
          {loading ? 'Connecting to Google...' : 'Continue with Google'}
        </Text>
      </Pressable>

      {helperText ? (
        <Text
          style={{
            fontSize: 12,
            lineHeight: 18,
            color: theme.colors.inkSoft,
            textAlign: 'center',
          }}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  )
}
