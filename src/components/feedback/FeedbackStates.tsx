import { Text, View, useWindowDimensions } from 'react-native'

import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { AppButton } from '@/components/ui/AppButton'
import { theme } from '@/constants/theme'

type FeedbackTone = 'neutral' | 'error' | 'warning'

type FeedbackAction = {
  label: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost'
}

interface FeedbackStateProps {
  title: string
  message: string
  eyebrow?: string
  align?: 'start' | 'center'
  tone?: FeedbackTone
  actions?: FeedbackAction[]
}

const toneStyles: Record<
  FeedbackTone,
  { borderColor: string; backgroundColor: string; eyebrowColor: string }
> = {
  neutral: {
    borderColor: theme.colors.stroke,
    backgroundColor: theme.colors.surface,
    eyebrowColor: theme.colors.inkMuted,
  },
  error: {
    borderColor: '#FECACA',
    backgroundColor: theme.colors.errorSubtle,
    eyebrowColor: theme.colors.error,
  },
  warning: {
    borderColor: '#FDE68A',
    backgroundColor: theme.colors.warningSubtle,
    eyebrowColor: theme.colors.warning,
  },
}

const FeedbackStateCard = ({
  title,
  message,
  eyebrow,
  align = 'center',
  tone = 'neutral',
  actions = [],
}: FeedbackStateProps) => {
  const styles = toneStyles[tone]
  const centered = align === 'center'
  const { width } = useWindowDimensions()
  const stackActions = actions.length > 1 && width < 390

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.sm,
        alignItems: centered ? 'center' : 'stretch',
        borderColor: styles.borderColor,
        backgroundColor: styles.backgroundColor,
      }}
    >
      <View style={{ gap: theme.spacing.xs, alignItems: centered ? 'center' : 'flex-start' }}>
        {eyebrow ? (
          <Text
            style={{
              color: styles.eyebrowColor,
              fontSize: 12,
              fontWeight: '800',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              textAlign: centered ? 'center' : 'left',
            }}
          >
            {eyebrow}
          </Text>
        ) : null}
        <Text
          style={{
            color: theme.colors.ink,
            fontSize: 15,
            fontWeight: '800',
            textAlign: centered ? 'center' : 'left',
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            color: theme.colors.inkSoft,
            fontSize: 14,
            lineHeight: 22,
            textAlign: centered ? 'center' : 'left',
          }}
        >
          {message}
        </Text>
      </View>

      {actions.length > 0 ? (
        <View
          style={{
            width: '100%',
            flexDirection: stackActions ? 'column' : 'row',
            gap: theme.spacing.sm,
          }}
        >
          {actions.map((action) => (
            <View
              key={action.label}
              style={{ flex: stackActions ? undefined : actions.length > 1 ? 1 : undefined }}
            >
              <AppButton
                fullWidth
                variant={action.variant ?? (tone === 'error' ? 'secondary' : 'primary')}
                onPress={action.onPress}
              >
                {action.label}
              </AppButton>
            </View>
          ))}
        </View>
      ) : null}
    </SurfaceCard>
  )
}

export const LoadingState = ({
  title,
  message,
  align,
}: Omit<FeedbackStateProps, 'tone' | 'actions'>) => (
  <FeedbackStateCard
    eyebrow="Loading"
    title={title}
    message={message}
    align={align}
    tone="neutral"
  />
)

export const ErrorState = ({
  title,
  message,
  eyebrow,
  align,
  actions,
}: Omit<FeedbackStateProps, 'tone'>) => (
  <FeedbackStateCard
    eyebrow={eyebrow ?? 'Something went wrong'}
    title={title}
    message={message}
    align={align}
    tone="error"
    actions={actions}
  />
)

export const EmptyState = ({
  title,
  message,
  eyebrow,
  align,
  actions,
  tone = 'neutral',
}: FeedbackStateProps) => (
  <FeedbackStateCard
    eyebrow={eyebrow}
    title={title}
    message={message}
    align={align}
    tone={tone}
    actions={actions}
  />
)
