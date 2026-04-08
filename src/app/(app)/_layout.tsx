import { Stack } from 'expo-router'
import { View } from 'react-native'

import { CompareTray } from '@/features/compare/components/CompareTray'

export default function AppLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }} />
      <CompareTray />
    </View>
  )
}
