import { PropsWithChildren } from 'react'
import { ActivityIndicator, Pressable, Text, ViewStyle } from 'react-native'

import { theme } from '@/constants/theme'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

interface AppButtonProps extends PropsWithChildren {
  variant?: ButtonVariant
  fullWidth?: boolean
  disabled?: boolean
  loading?: boolean
  onPress?: () => void
}

const getButtonStyles = (
  variant: ButtonVariant,
  disabled: boolean
): { container: ViewStyle; textColor: string } => {
  if (variant === 'secondary') {
    return {
      container: {
        backgroundColor: theme.colors.surfaceHigh,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        opacity: disabled ? 0.55 : 1,
      },
      textColor: theme.colors.ink,
    }
  }

  if (variant === 'ghost') {
    return {
      container: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        opacity: disabled ? 0.55 : 1,
      },
      textColor: theme.colors.inkSoft,
    }
  }

  return {
    container: {
      backgroundColor: disabled ? theme.colors.strokeStrong : theme.colors.accentBrand,
      borderWidth: 1,
      borderColor: disabled ? theme.colors.strokeStrong : theme.colors.accentBrand,
    },
    textColor: '#FFFFFF',
  }
}

export const AppButton = ({
  children,
  variant = 'primary',
  fullWidth = false,
  disabled = false,
  loading = false,
  onPress,
}: AppButtonProps) => {
  const { container, textColor } = getButtonStyles(variant, disabled)
  const isDisabled = disabled || loading

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: theme.radii.lg,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: pressed && !isDisabled ? 0.9 : 1,
        },
        container,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text
          style={{
            color: textColor,
            fontSize: 14,
            fontWeight: '700',
            textAlign: 'center',
          }}
        >
          {children}
        </Text>
      )}
    </Pressable>
  )
}
