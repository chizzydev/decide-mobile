import { ReactNode } from 'react'
import { Text, TextInput, TextInputProps, View } from 'react-native'

import { theme } from '@/constants/theme'

interface AuthFieldProps extends TextInputProps {
  label: string
  rightAccessory?: ReactNode
}

export const AuthField = ({
  label,
  rightAccessory,
  ...inputProps
}: AuthFieldProps) => {
  return (
    <View style={{ gap: 6 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: '600',
            color: theme.colors.ink,
          }}
        >
          {label}
        </Text>
        {rightAccessory}
      </View>
      <TextInput
        placeholderTextColor={theme.colors.inkMuted}
        style={{
          width: '100%',
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: theme.radii.sm,
          fontSize: 14,
          color: theme.colors.ink,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
        }}
        {...inputProps}
      />
    </View>
  )
}
