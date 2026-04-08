import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'

export const AppWordmark = () => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text
        style={{
          color: theme.colors.ink,
          fontSize: 18,
          fontWeight: '900',
          letterSpacing: -0.4,
        }}
      >
        deci
      </Text>
      <Text
        style={{
          color: theme.colors.accentBrand,
          fontSize: 18,
          fontWeight: '900',
          letterSpacing: -0.4,
        }}
      >
        de
      </Text>
    </View>
  )
}
