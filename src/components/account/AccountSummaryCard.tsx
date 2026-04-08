import { ReactNode } from 'react'
import { Text, View, useWindowDimensions } from 'react-native'

import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'

type AccountSummaryTone = 'accent' | 'neutral'

interface AccountSummaryCardProps {
  eyebrow: string
  title: string
  message: string
  highlights?: string[]
  footnote?: string
  tone?: AccountSummaryTone
  children?: ReactNode
}

const chunkHighlights = (items: string[], size: number) => {
  const rows: string[][] = []

  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size))
  }

  return rows
}

export const AccountSummaryCard = ({
  eyebrow,
  title,
  message,
  highlights = [],
  footnote,
  tone = 'accent',
  children,
}: AccountSummaryCardProps) => {
  const { width } = useWindowDimensions()
  const columns = width < 360 ? 1 : 2
  const highlightRows = chunkHighlights(highlights, columns)
  const isAccent = tone === 'accent'

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.md,
        borderColor: isAccent ? theme.colors.accent : theme.colors.stroke,
        backgroundColor: isAccent ? theme.colors.accentSubtle : theme.colors.surface,
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 12,
            fontWeight: '800',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>
          {title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {message}
        </Text>
      </View>

      {highlightRows.length > 0 ? (
        <View style={{ gap: theme.spacing.xs }}>
          {highlightRows.map((row) => (
            <View
              key={row.join('|')}
              style={{
                flexDirection: columns === 1 ? 'column' : 'row',
                gap: theme.spacing.xs,
              }}
            >
              {row.map((item) => (
                <View
                  key={item}
                  style={{
                    flex: columns === 1 ? undefined : 1,
                    minHeight: 42,
                    borderRadius: theme.radii.lg,
                    borderWidth: 1,
                    borderColor: theme.colors.stroke,
                    backgroundColor: theme.colors.surface,
                    justifyContent: 'center',
                    paddingHorizontal: theme.spacing.sm,
                    paddingVertical: theme.spacing.xs,
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.ink,
                      fontSize: 12,
                      fontWeight: '700',
                      textAlign: 'center',
                    }}
                  >
                    {item}
                  </Text>
                </View>
              ))}
              {columns > 1 && row.length < columns ? (
                <View style={{ flex: 1 }} />
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {footnote ? (
        <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
          {footnote}
        </Text>
      ) : null}

      {children}
    </SurfaceCard>
  )
}
