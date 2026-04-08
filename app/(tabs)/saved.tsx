import { Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function SavedTabScreen() {
  return (
    <AppScreen
      title="Saved phones"
      subtitle="This is ready for either local-first saves or server sync once mobile auth tokens exist."
    >
      <View
        style={{
          padding: theme.spacing.lg,
          borderRadius: theme.radii.card,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          gap: theme.spacing.sm,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
          Suggested v1 behavior
        </Text>
        <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
          Start with local saved phones so Android users get value immediately. Add server sync only
          after the API exposes proper token-based identity.
        </Text>
      </View>
    </AppScreen>
  )
}
