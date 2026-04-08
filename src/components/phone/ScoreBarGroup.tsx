import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'

interface ScoreBarGroupProps {
  scores: {
    battery: number
    camera: number
    performance: number
    build: number
  }
}

const SCORE_LABELS = {
  battery: 'Battery',
  camera: 'Camera',
  performance: 'Performance',
  build: 'Build',
} as const

export const ScoreBarGroup = ({ scores }: ScoreBarGroupProps) => {
  return (
    <View style={{ gap: theme.spacing.xs }}>
      {(Object.keys(scores) as Array<keyof typeof scores>).map((key) => {
        const score = scores[key]

        return (
          <View key={key} style={{ gap: 4 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.inkSoft }}>
                {SCORE_LABELS[key]}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.ink }}>
                {score}/10
              </Text>
            </View>
            <View
              style={{
                height: 6,
                borderRadius: theme.radii.pill,
                overflow: 'hidden',
                backgroundColor: theme.colors.surfaceHigh,
              }}
            >
              <View
                style={{
                  width: `${Math.min(100, Math.max(0, score * 10))}%`,
                  height: '100%',
                  borderRadius: theme.radii.pill,
                  backgroundColor: theme.colors.accentBrand,
                }}
              />
            </View>
          </View>
        )
      })}
    </View>
  )
}
