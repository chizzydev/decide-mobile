import { AnalyzeParityContent } from '@/features/analyze/components/AnalyzeParityContent'

export const AnalyzeScreen = () => <AnalyzeParityContent />

/* const LegacyAnalyzeScreen = () => {
  return (
    <AppScreen
      title="Analyze"
      subtitle="This route is reserved for the native rebuild of Decide’s exact “Should I Buy This Phone?” flow from the web app."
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
          Next implementation chunk
        </Text>
        <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
          This screen will mirror the web analyzer flow: phone search, selection, budget presets,
          use-case selection, verdict card, dealbreaker state, and alternatives.
        </Text>
      </View>
    </AppScreen>
  )
} */
