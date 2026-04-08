import { PropsWithChildren } from 'react'
import { StyleProp, View, ViewStyle } from 'react-native'

import { theme } from '@/constants/theme'

interface AuthCardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>
}

export const AuthCard = ({ children, style }: AuthCardProps) => {
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}
