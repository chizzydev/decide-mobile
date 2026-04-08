import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'

export const AuthDivider = () => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.stroke }} />
      <Text style={{ fontSize: 12, color: theme.colors.inkMuted }}>or</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.stroke }} />
    </View>
  )
}
