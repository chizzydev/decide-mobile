import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { EmptyState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppButton } from '@/components/ui/AppButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { getRecommendationHistory } from '@/features/assistant/utils/resultHistory'
import { useAuthStore } from '@/store/auth-store'
import { formatFullNaira } from '@/utils/formatNaira'

export const ResultHistoryScreen = () => {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)

  const historyQuery = useQuery({
    queryKey: ['recommendation-history', user?.id ?? 'guest'],
    queryFn: () => getRecommendationHistory(user!.id),
    enabled: Boolean(user?.id),
  })

  if (!user) {
    return (
      <AppScreen
        eyebrow="Result history"
        title="Sign in to save recommendations"
        subtitle="Saved recommendation snapshots belong to your Decide account."
      >
        <EmptyState
          title="Account required"
          message="Sign in or create an account before saving Advisor results."
          actions={[
            { label: 'Sign in', onPress: () => router.push('/login?redirectTo=%2Fresults' as never) },
            { label: 'Create account', onPress: () => router.push('/register?redirectTo=%2Fresults' as never) },
          ]}
        />
      </AppScreen>
    )
  }

  if (historyQuery.isLoading) {
    return (
      <AppScreen eyebrow="Result history" title="Saved recommendations">
        <LoadingState title="Loading saved results..." message="Checking your saved Advisor snapshots." />
      </AppScreen>
    )
  }

  const items = historyQuery.data ?? []

  return (
    <AppScreen
      eyebrow="Result history"
      title="Saved recommendations"
      subtitle="A private on-device history of Advisor snapshots you chose to keep."
    >
      {items.length === 0 ? (
        <EmptyState
          title="No saved results yet"
          message="Run Advisor and save a recommendation result when you want to return to it."
          actions={[{ label: 'Open Advisor', onPress: () => router.push('/assistant' as never) }]}
        />
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          {items.map((item) => (
            <SurfaceCard key={item.id} style={{ gap: theme.spacing.sm }}>
              <Text style={{ color: theme.colors.accentBrand, fontSize: 11, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' }}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
              <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
                {item.title}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {item.os_type === 'ios' ? 'iPhone' : 'Android'} recommendation for {item.usage_type}, up to {formatFullNaira(item.budget_max)}.
              </Text>
              {item.top_phone_slug ? (
                <AppButton
                  variant="secondary"
                  onPress={() => router.push(`/phones/${item.top_phone_slug}` as never)}
                >
                  Open top phone
                </AppButton>
              ) : null}
            </SurfaceCard>
          ))}
        </View>
      )}
    </AppScreen>
  )
}
