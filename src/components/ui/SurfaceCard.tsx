import { PropsWithChildren } from 'react'
import { StyleProp, View, ViewStyle } from 'react-native'

import { theme } from '@/constants/theme'

interface SurfaceCardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>
  padded?: boolean
}

export const SurfaceCard = ({ children, style, padded = true }: SurfaceCardProps) => {
  return (
    <View
      style={[
        {
          borderRadius: theme.radii.xl,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          backgroundColor: theme.colors.surface,
          padding: padded ? theme.spacing.md : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}
