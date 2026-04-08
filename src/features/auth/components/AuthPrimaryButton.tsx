import { Pressable, Text } from 'react-native'

import { theme } from '@/constants/theme'

interface AuthPrimaryButtonProps {
  label: string
  disabled?: boolean
  onPress?: () => void
}

export const AuthPrimaryButton = ({
  label,
  disabled = false,
  onPress,
}: AuthPrimaryButtonProps) => {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: '100%',
        paddingVertical: 10,
        borderRadius: theme.radii.sm,
        backgroundColor: theme.colors.accent,
        opacity: disabled ? 0.5 : pressed ? 0.92 : 1,
      })}
    >
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: 14,
          fontWeight: '700',
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}
