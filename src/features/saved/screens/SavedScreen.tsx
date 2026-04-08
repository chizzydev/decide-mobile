import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { getSavedPhones, removeSavedPhoneFromAccount, savedPhonesQueryKey } from '@/api/saved'
import { AccountSummaryCard } from '@/components/account/AccountSummaryCard'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { SavedPhoneItem } from '@/types/domain'
import { formatCompactNaira } from '@/utils/formatNaira'

const SavedPhoneRow = ({
  phone,
  onOpen,
  onRemove,
  removing,
}: {
  phone: SavedPhoneItem
  onOpen: () => void
  onRemove: () => void
  removing: boolean
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => ({
        opacity: pressed ? 0.96 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={68} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: 12,
              fontWeight: '700',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
            }}
          >
            {phone.brand_name}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
            {phone.name}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13 }}>
            {formatCompactNaira(phone.price_ngn)}
          </Text>
          <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
            Saved{' '}
            {new Date(phone.created_at).toLocaleDateString('en-NG', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
      </View>
    </Pressable>

    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      <View style={{ flex: 1 }}>
        <AppButton fullWidth variant="secondary" onPress={onOpen}>
          View details
        </AppButton>
      </View>
      <View style={{ flex: 1 }}>
        <AppButton fullWidth variant="ghost" onPress={onRemove} disabled={removing}>
          {removing ? 'Removing...' : 'Remove'}
        </AppButton>
      </View>
    </View>
  </SurfaceCard>
)

export const SavedScreen = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const [screenError, setScreenError] = useState<string | null>(null)
  const [screenErrorAt, setScreenErrorAt] = useState<number | null>(null)
  const capabilityCopy = getMobileCapabilityCopy('saved_sync', Boolean(user))
  const savedQueryKey = savedPhonesQueryKey(user?.id)
  const savedQuery = useQuery({
    queryKey: savedQueryKey,
    queryFn: () => getSavedPhones(),
    enabled: Boolean(user),
  })
  const removeMutation = useMutation({
    mutationFn: (phoneId: number) => removeSavedPhoneFromAccount(phoneId),
    onMutate: async (phoneId: number) => {
      setScreenError(null)
      setScreenErrorAt(null)
      await queryClient.cancelQueries({ queryKey: savedQueryKey })
      const previousSavedPhones =
        queryClient.getQueryData<SavedPhoneItem[]>(savedQueryKey) ?? []

      queryClient.setQueryData<SavedPhoneItem[]>(
        savedQueryKey,
        previousSavedPhones.filter((phone) => phone.phone_id !== phoneId)
      )

      return { previousSavedPhones }
    },
    onSuccess: () => {
      setScreenError(null)
      setScreenErrorAt(null)
    },
    onError: (error, _phoneId, context) => {
      queryClient.setQueryData<SavedPhoneItem[]>(
        savedQueryKey,
        context?.previousSavedPhones ?? []
      )
      setScreenError((error as Error).message)
      setScreenErrorAt(Date.now())
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: savedQueryKey,
      })
    },
  })

  const savedPhones = savedQuery.data ?? []
  const hasSavedPhones = savedPhones.length > 0

  useEffect(() => {
    if (
      screenError &&
      screenErrorAt &&
      !removeMutation.isPending &&
      savedQuery.isSuccess &&
      !savedQuery.isError &&
      savedQuery.dataUpdatedAt > screenErrorAt
    ) {
      setScreenError(null)
      setScreenErrorAt(null)
    }
  }, [
    removeMutation.isPending,
    savedQuery.dataUpdatedAt,
    savedQuery.isError,
    savedQuery.isSuccess,
    screenError,
    screenErrorAt,
  ])

  return (
    <AppScreen
      title="Saved phones"
      subtitle={
        user
          ? 'Your synced Decide shortlist.'
          : 'Sign in when you want saving to follow your Decide account.'
      }
    >
      {screenError ? (
        <ErrorState
          eyebrow="Saved phones"
          title="Could not update your shortlist"
          message={screenError}
          align="start"
        />
      ) : null}

      {!user ? (
        <>
          <EmptyState
            eyebrow={capabilityCopy.eyebrow}
            title={capabilityCopy.title}
            message={capabilityCopy.message}
            actions={[
              {
                label: 'Log in',
                onPress: () => router.push('/login?redirectTo=%2Fsaved'),
              },
              {
                label: 'Create account',
                onPress: () => router.push('/register?redirectTo=%2Fsaved'),
                variant: 'secondary',
              },
            ]}
          />

          <AccountSummaryCard
            eyebrow="Guest mode still works"
            title="You can explore the full Decide flow before signing in"
            message="Browse, compare, analyze, and use the AI agent normally. Saving is the only part that now waits for a real account so your shortlist follows you properly."
            highlights={['Browse phones', 'Compare options', 'Use Analyze', 'Open AI agent']}
          >
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="secondary" onPress={() => router.push('/phones')}>
                  Browse phones
                </AppButton>
              </View>
              <View style={{ flex: 1 }}>
                <AppButton fullWidth variant="ghost" onPress={() => router.push('/assistant')}>
                  Open Assistant
                </AppButton>
              </View>
            </View>
          </AccountSummaryCard>
        </>
      ) : savedQuery.isLoading ? (
        <LoadingState
          eyebrow={capabilityCopy.eyebrow}
          title="Loading your saved phones..."
          message="Pulling the shortlist tied to your Decide account."
          align="start"
        />
      ) : savedQuery.isError && !hasSavedPhones ? (
        <ErrorState
          eyebrow="Saved phones"
          title="Could not load your saved phones"
          message={(savedQuery.error as Error).message}
          align="start"
          actions={[
            {
              label: 'Try again',
              onPress: () => void savedQuery.refetch(),
            },
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
              variant: 'ghost',
            },
          ]}
        />
      ) : !hasSavedPhones ? (
        <EmptyState
          eyebrow={capabilityCopy.eyebrow}
          title={capabilityCopy.title}
          message="You are signed in, but this shortlist is still empty. Save a phone from Browse or Detail and it will show up here."
          align="start"
          actions={[
            {
              label: 'Browse phones',
              onPress: () => router.push('/phones'),
            },
            {
              label: 'Open Assistant',
              onPress: () => router.push('/assistant'),
              variant: 'ghost',
            },
          ]}
        />
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          <AccountSummaryCard
            eyebrow={capabilityCopy.eyebrow}
            title={`${savedPhones.length} phone${savedPhones.length === 1 ? '' : 's'} in your shortlist`}
            message="Everything you save from Browse or phone detail now lands here, tied to the same Decide account."
            highlights={['Open from here', 'Remove anytime']}
            footnote={`Signed in as ${user.email}.`}
          />

          {savedPhones.map((phone) => (
            <SavedPhoneRow
              key={phone.id}
              phone={phone}
              removing={
                removeMutation.isPending &&
                removeMutation.variables === phone.phone_id
              }
              onOpen={() =>
                router.push({
                  pathname: '/phones/[slug]',
                  params: { slug: phone.slug },
                })
              }
              onRemove={() => removeMutation.mutate(phone.phone_id)}
            />
          ))}
        </View>
      )}
    </AppScreen>
  )
}
