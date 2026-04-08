import { Link } from 'expo-router'
import { Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function NotFoundScreen() {
  return (
    <AppScreen
      title="Page not found"
      subtitle="That route does not exist in the mobile scaffold yet."
    >
      <View
        style={{
          padding: theme.spacing.lg,
          borderRadius: theme.radii.card,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
        }}
      >
        <Link href="/assistant" style={{ color: theme.colors.accentDeep, fontWeight: '700' }}>
          Go back to Assistant
        </Link>
      </View>
    </AppScreen>
  )
}
