import { Link } from 'expo-router'
import { Pressable, Text } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function NotFoundScreen() {
  return (
    <AppScreen
      title="Page not found"
      subtitle="That route does not exist in the current Decide app shell."
    >
      <Link href="/assistant" asChild>
        <Pressable
          style={{
            padding: theme.spacing.md,
            borderRadius: theme.radii.card,
            backgroundColor: theme.colors.accentDeep,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>
            Go to Assistant
          </Text>
        </Pressable>
      </Link>
    </AppScreen>
  )
}
