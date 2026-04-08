import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Modal, Pressable, Text, View, type GestureResponderEvent } from 'react-native'

import {
  getSavedPhones,
  removeSavedPhoneFromAccount,
  savePhoneToAccount,
  savedPhonesQueryKey,
} from '@/api/saved'
import { AppButton } from '@/components/ui/AppButton'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { SavedPhoneItem } from '@/types/domain'

interface SavePhoneButtonProps {
  phoneId: number
  phoneName: string
  variant?: 'floating' | 'inline'
}

export const SavePhoneButton = ({
  phoneId,
  phoneName,
  variant = 'floating',
}: SavePhoneButtonProps) => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const hydrated = useAuthStore((state) => state.hydrated)
  const [open, setOpen] = useState(false)
  const [sheetError, setSheetError] = useState<string | null>(null)
  const [optimisticSavedState, setOptimisticSavedState] = useState<boolean | null>(null)
  const hasSession = Boolean(user)
  const capabilityCopy = getMobileCapabilityCopy('saved_sync', hasSession)
  const savedQueryKey = savedPhonesQueryKey(user?.id)

  const savedQuery = useQuery({
    queryKey: savedQueryKey,
    queryFn: () => getSavedPhones(),
    enabled: hydrated && hasSession,
    staleTime: 30_000,
  })

  const serverIsSaved = (savedQuery.data ?? []).some((item) => item.phone_id === phoneId)

  const toggleMutation = useMutation({
    mutationFn: (nextSavedState: boolean) =>
      nextSavedState
        ? savePhoneToAccount(phoneId)
        : removeSavedPhoneFromAccount(phoneId),
    onMutate: async (nextSavedState: boolean) => {
      setSheetError(null)
      setOptimisticSavedState(nextSavedState)
      await queryClient.cancelQueries({ queryKey: savedQueryKey })
      const previousSavedPhones =
        queryClient.getQueryData<SavedPhoneItem[]>(savedQueryKey) ?? []

      if (!nextSavedState) {
        queryClient.setQueryData<SavedPhoneItem[]>(
          savedQueryKey,
          previousSavedPhones.filter((item) => item.phone_id !== phoneId)
        )
      }

      return { previousIsSaved: serverIsSaved, previousSavedPhones }
    },
    onSuccess: () => {
      setSheetError(null)
    },
    onError: (error, _nextSavedState, context) => {
      setOptimisticSavedState(context?.previousIsSaved ?? null)
      queryClient.setQueryData<SavedPhoneItem[]>(
        savedQueryKey,
        context?.previousSavedPhones ?? []
      )
      setSheetError((error as Error).message)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: savedQueryKey,
      })
    },
  })

  useEffect(() => {
    if (optimisticSavedState == null || toggleMutation.isPending) {
      return
    }

    if (serverIsSaved === optimisticSavedState) {
      setOptimisticSavedState(null)
    }
  }, [optimisticSavedState, serverIsSaved, toggleMutation.isPending])

  useEffect(() => {
    if (!sheetError || toggleMutation.isPending || savedQuery.isError || !savedQuery.isSuccess) {
      return
    }

    setSheetError(null)
  }, [sheetError, toggleMutation.isPending, savedQuery.isError, savedQuery.isSuccess])

  const isSaved = optimisticSavedState ?? serverIsSaved

  const handlePress = (event?: GestureResponderEvent) => {
    event?.stopPropagation()

    if (!hasSession) {
      setOpen(true)
      return
    }

    setSheetError(null)
    toggleMutation.mutate(!isSaved)
  }

  const closeSheet = () => setOpen(false)
  const heartColor = isSaved ? theme.colors.accentBrand : theme.colors.inkMuted

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasSession
            ? isSaved
              ? `Remove ${phoneName} from saved phones`
              : `Save ${phoneName} for later`
            : `Sign in to save ${phoneName}`
        }
        disabled={toggleMutation.isPending}
        onPress={handlePress}
        style={({ pressed }) =>
          variant === 'floating'
            ? {
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: theme.radii.pill,
                borderWidth: 1,
                borderColor: isSaved ? theme.colors.accentBrand : theme.colors.stroke,
                backgroundColor: isSaved
                  ? theme.colors.accentSubtle
                  : 'rgba(255,255,255,0.92)',
                shadowColor: '#0F172A',
                shadowOpacity: 0.08,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
                opacity: pressed && !toggleMutation.isPending ? 0.92 : 1,
              }
            : {
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.xs,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: isSaved ? theme.colors.accentBrand : theme.colors.stroke,
                backgroundColor: isSaved ? theme.colors.accentSubtle : theme.colors.surface,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                opacity: pressed && !toggleMutation.isPending ? 0.94 : 1,
              }
        }
      >
        <Text
          style={{
            color: heartColor,
            fontSize: 16,
            lineHeight: 18,
            fontWeight: '700',
          }}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {isSaved ? '\u2665' : '\u2661'}
        </Text>
        {variant === 'inline' ? (
          <Text
            style={{
              color: isSaved ? theme.colors.accentDeep : theme.colors.ink,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            {toggleMutation.isPending ? 'Updating...' : isSaved ? 'Saved' : 'Save for later'}
          </Text>
        ) : null}
      </Pressable>

      {sheetError && variant === 'inline' ? (
        <View
          style={{
            marginTop: theme.spacing.xs,
            paddingHorizontal: theme.spacing.xs,
          }}
        >
          <Text
            style={{
              color: theme.colors.error,
              fontSize: 12,
              lineHeight: 18,
            }}
          >
            {sheetError}
          </Text>
        </View>
      ) : null}

      <Modal
        animationType="slide"
        transparent
        visible={open && !hasSession}
        onRequestClose={closeSheet}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={closeSheet} />

          <View
            style={{
              borderTopLeftRadius: theme.radii.xl,
              borderTopRightRadius: theme.radii.xl,
              backgroundColor: theme.colors.canvas,
              paddingHorizontal: theme.spacing.lg,
              paddingTop: theme.spacing.sm,
              paddingBottom: theme.spacing.xl,
              gap: theme.spacing.md,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 40,
                height: 4,
                borderRadius: theme.radii.pill,
                backgroundColor: theme.colors.strokeStrong,
              }}
            />

            <View style={{ gap: 4 }}>
              <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
                {capabilityCopy.title}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {phoneName}
              </Text>
            </View>

            <View
              style={{
                gap: theme.spacing.xs,
                padding: theme.spacing.md,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: theme.colors.surface,
              }}
            >
              <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                {capabilityCopy.eyebrow}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {capabilityCopy.message}
              </Text>
            </View>

            {hydrated ? (
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <AppButton
                    fullWidth
                    variant="ghost"
                    onPress={() => {
                      closeSheet()
                      router.push('/register')
                    }}
                  >
                    Register
                  </AppButton>
                </View>
                <View style={{ flex: 1 }}>
                  <AppButton
                    fullWidth
                    onPress={() => {
                      closeSheet()
                      router.push('/login')
                    }}
                  >
                    Sign in
                  </AppButton>
                </View>
              </View>
            ) : null}

            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
              Saved phones now sync to your Decide account on mobile once you sign in. Guests can
              still browse, compare, and analyze without losing parity in the rest of the product.
            </Text>
          </View>
        </View>
      </Modal>
    </>
  )
}
