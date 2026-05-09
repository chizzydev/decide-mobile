import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { getMyAlertEntitlement } from '@/api/alerts'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'

export const alertEntitlementQueryKey = (userId: string | null | undefined) =>
  ['alert-entitlement', userId ?? 'guest'] as const

const ALERT_PRO_PRICE_LABEL = 'N500 / 30d'

export const AlertPlanStatusCard = ({ compact = false }: { compact?: boolean }) => {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const entitlementQuery = useQuery({
    queryKey: alertEntitlementQueryKey(user?.id),
    queryFn: getMyAlertEntitlement,
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  })

  if (!user) {
    return (
      <SurfaceCard style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          <InlinePill label="Alert status" tone="muted" />
          <InlinePill label="Sign in required" tone="muted" />
        </View>
        <Text style={{ color: theme.colors.ink, fontSize: compact ? 16 : 18, fontWeight: '900' }}>
          Sign in to see your alert plan
        </Text>
        {!compact ? (
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Your alert limits, Pro access, Smart Nearby, and Jiji permissions belong to your Decide account.
          </Text>
        ) : null}
      </SurfaceCard>
    )
  }

  const entitlement = entitlementQuery.data
  const isPro = entitlement?.plan === 'premium'
  const title = entitlementQuery.isLoading
    ? 'Checking your alert plan'
    : isPro
      ? 'Alert Pro active'
      : 'Free Launch active'
  const message = entitlementQuery.isError
    ? 'Could not refresh your current alert plan. Existing alerts still remain tied to your account.'
    : isPro
      ? 'You have 10 active alerts, Smart Nearby matches, and optional Jiji marketplace leads unlocked.'
      : `You have 1 exact trusted-store alert. Alert Pro is ${ALERT_PRO_PRICE_LABEL}; upgrade from any alert setup to unlock Smart Nearby and Jiji leads.`

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.sm,
        borderColor: isPro ? '#99F6E4' : theme.colors.stroke,
        backgroundColor: isPro ? theme.colors.accentSubtle : theme.colors.surface,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        <InlinePill label={isPro ? 'Pro plan' : 'Free plan'} tone={isPro ? 'accent' : 'muted'} />
        {entitlement ? (
          <InlinePill
            label={`${entitlement.max_active_alerts} active alert${entitlement.max_active_alerts === 1 ? '' : 's'}`}
            tone={isPro ? 'accent' : 'muted'}
          />
        ) : null}
        {!isPro ? <InlinePill label={`Pro ${ALERT_PRO_PRICE_LABEL}`} tone="muted" /> : null}
        {isPro ? <InlinePill label="Jiji unlocked" tone="accent" /> : null}
      </View>
      <Text style={{ color: theme.colors.ink, fontSize: compact ? 16 : 18, fontWeight: '900' }}>
        {title}
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {message}
      </Text>
      {!compact && !isPro ? (
        <AppButton variant="secondary" onPress={() => router.push('/phones' as never)}>
          Set an alert
        </AppButton>
      ) : null}
    </SurfaceCard>
  )
}
