import { Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function AlertsTabScreen() {
  return (
    <AppScreen
      title="Price alerts"
      subtitle="The screen shell is here. The backend contract for device tokens and user-bound alert ownership should come next."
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
          Recommended backend additions
        </Text>
        <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
          Add device-token registration, user-bound alert endpoints, and push notification dispatch
          before shipping this tab as a fully live feature.
        </Text>
      </View>
    </AppScreen>
  )
}
