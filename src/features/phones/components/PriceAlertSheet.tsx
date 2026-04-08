import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { createPriceAlert } from '@/api/alerts'
import { myPriceAlertsQueryKey } from '@/api/alerts'
import { AppButton } from '@/components/ui/AppButton'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { formatFullNaira } from '@/utils/formatNaira'

interface PriceAlertSheetProps {
  phoneId: number
  phoneName: string
  redirectTo?: string
  lowestPrice?: number | null
  buttonLabel?: string
  buttonVariant?: 'primary' | 'secondary' | 'ghost'
  fullWidth?: boolean
}

export const PriceAlertSheet = ({
  phoneId,
  phoneName,
  redirectTo = '/phones',
  lowestPrice,
  buttonLabel = 'Set price alert',
  buttonVariant = 'secondary',
  fullWidth = true,
}: PriceAlertSheetProps) => {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userEmail = user?.email ?? null
  const [open, setOpen] = useState(false)
  const [targetPrice, setTargetPrice] = useState('')
  const [store, setStore] = useState<'' | 'jumia' | 'slot'>('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const isSignedIn = Boolean(userEmail)
  const capabilityCopy = getMobileCapabilityCopy('authenticated_alerts', isSignedIn)
  const sheetMaxHeight = Math.min(height - insets.top - theme.spacing.lg, 720)
  const footerBottomPadding = Math.max(theme.spacing.md, insets.bottom + theme.spacing.xs)

  const placeholderPrice = useMemo(() => {
    if (!lowestPrice) return '400000'
    return String(Math.floor(lowestPrice * 0.95))
  }, [lowestPrice])

  const reset = () => {
    setTargetPrice('')
    setStore('')
    setError(null)
    setSuccess(null)
    setSubmitting(false)
  }

  const close = () => {
    setOpen(false)
    setError(null)
  }

  const submit = async () => {
    setError(null)
    setSuccess(null)

    const normalizedPhoneId = Number(phoneId)
    const parsedTargetPrice = Number(targetPrice.replace(/[^\d]/g, ''))

    if (!isSignedIn || !userEmail) {
      setError('Sign in to create a Decide price alert.')
      return
    }

    if (!Number.isInteger(normalizedPhoneId) || normalizedPhoneId <= 0) {
      setError('This phone could not be identified for alerts. Reload the details and try again.')
      return
    }

    if (!parsedTargetPrice || parsedTargetPrice < 10_000) {
      setError('Enter a realistic target price of at least N10,000.')
      return
    }

    setSubmitting(true)
    try {
      await createPriceAlert({
        phone_id: normalizedPhoneId,
        target_price: parsedTargetPrice,
        store: store || undefined,
      })

      await queryClient.invalidateQueries({
        queryKey: myPriceAlertsQueryKey(user?.id),
      })

      setSuccess(
        `Decide will email ${userEmail} when ${phoneName} drops to ${formatFullNaira(parsedTargetPrice)}${store ? ` on ${store === 'slot' ? 'Slot' : 'Jumia'}` : ' on any store'}.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the price alert.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <AppButton
        fullWidth={fullWidth}
        variant={buttonVariant}
        onPress={() => {
          reset()
          setOpen(true)
        }}
      >
        {buttonLabel}
      </AppButton>

      <Modal
        animationType="slide"
        transparent
        visible={open}
        onRequestClose={close}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={close} />

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
          >
            <View
              style={{
                maxHeight: sheetMaxHeight,
                borderTopLeftRadius: theme.radii.xl,
                borderTopRightRadius: theme.radii.xl,
                backgroundColor: theme.colors.canvas,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                overflow: 'hidden',
              }}
            >
              <ScrollView
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: theme.spacing.lg,
                  paddingTop: theme.spacing.sm,
                  paddingBottom: theme.spacing.md,
                  gap: theme.spacing.md,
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
                    Set price alert
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                    {phoneName}
                  </Text>
                </View>

                {typeof lowestPrice === 'number' ? (
                  <View
                    style={{
                      paddingHorizontal: theme.spacing.md,
                      paddingVertical: theme.spacing.sm,
                      borderRadius: theme.radii.lg,
                      borderWidth: 1,
                      borderColor: theme.colors.stroke,
                      backgroundColor: theme.colors.surface,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      gap: theme.spacing.sm,
                    }}
                  >
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '600' }}>
                      Current lowest price
                    </Text>
                    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                      {formatFullNaira(lowestPrice)}
                    </Text>
                  </View>
                ) : null}

                {!isSignedIn ? (
                  <View style={{ gap: theme.spacing.md }}>
                    <View
                      style={{
                        gap: theme.spacing.xs,
                        padding: theme.spacing.md,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: 'rgba(20, 184, 166, 0.18)',
                        backgroundColor: theme.colors.accentSubtle,
                      }}
                    >
                      <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                        {capabilityCopy.eyebrow}
                      </Text>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                        {capabilityCopy.title}
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {capabilityCopy.message}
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
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                        Free plan
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        Up to 3 active alerts, up to 5 alert creations per 24 hours, and a 1 minute cooldown between new alerts.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={{ gap: theme.spacing.sm }}>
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
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                        Alert destination
                      </Text>
                      <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                        {userEmail}
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                        Decide ties alerts to your account email for better security and cleaner alert history.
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
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                        Free plan
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        Up to 3 active alerts, up to 5 alert creations per 24 hours, and a 1 minute cooldown between new alerts.
                      </Text>
                    </View>

                    <View style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                        Alert me when the price drops below
                      </Text>
                      <TextInput
                        keyboardType="number-pad"
                        placeholder={placeholderPrice}
                        placeholderTextColor={theme.colors.inkMuted}
                        value={targetPrice}
                        onChangeText={setTargetPrice}
                        style={{
                          minHeight: 48,
                          borderRadius: theme.radii.lg,
                          borderWidth: 1,
                          borderColor: theme.colors.stroke,
                          backgroundColor: theme.colors.surface,
                          paddingHorizontal: theme.spacing.md,
                          color: theme.colors.ink,
                          fontSize: 14,
                        }}
                      />
                    </View>

                    <View style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                        Store
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                        {[
                          { label: 'Any store', value: '' },
                          { label: 'Jumia', value: 'jumia' },
                          { label: 'Slot', value: 'slot' },
                        ].map((option) => {
                          const active = store === option.value
                          return (
                            <Pressable key={option.label} onPress={() => setStore(option.value as '' | 'jumia' | 'slot')}>
                              <Text
                                style={{
                                  paddingHorizontal: 12,
                                  paddingVertical: 8,
                                  borderRadius: theme.radii.pill,
                                  borderWidth: 1,
                                  borderColor: active ? theme.colors.accentBrand : theme.colors.stroke,
                                  backgroundColor: active ? theme.colors.accentSubtle : theme.colors.surface,
                                  color: active ? theme.colors.accentBrand : theme.colors.inkSoft,
                                  fontSize: 12,
                                  fontWeight: '700',
                                }}
                              >
                                {option.label}
                              </Text>
                            </Pressable>
                          )
                        })}
                      </View>
                    </View>
                  </View>
                )}

              </ScrollView>

              {!isSignedIn ? (
                <View
                  style={{
                    gap: theme.spacing.sm,
                    paddingHorizontal: theme.spacing.lg,
                    paddingTop: theme.spacing.sm,
                    paddingBottom: footerBottomPadding,
                    borderTopWidth: 1,
                    borderTopColor: theme.colors.stroke,
                    backgroundColor: theme.colors.canvas,
                  }}
                >
                  <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                    <View style={{ flex: 1 }}>
                      <AppButton fullWidth variant="ghost" onPress={close}>
                        Not now
                      </AppButton>
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppButton
                        fullWidth
                        variant="secondary"
                        onPress={() => {
                          close()
                          router.push(`/login?redirectTo=${encodeURIComponent(redirectTo)}`)
                        }}
                      >
                        Sign in
                      </AppButton>
                    </View>
                  </View>

                  <AppButton
                    fullWidth
                    onPress={() => {
                      close()
                      router.push(`/register?redirectTo=${encodeURIComponent(redirectTo)}`)
                    }}
                  >
                    Create account
                  </AppButton>
                </View>
              ) : (
                <View
                  style={{
                    gap: theme.spacing.sm,
                    paddingHorizontal: theme.spacing.lg,
                    paddingTop: theme.spacing.sm,
                    paddingBottom: footerBottomPadding,
                    borderTopWidth: 1,
                    borderTopColor: theme.colors.stroke,
                    backgroundColor: theme.colors.canvas,
                  }}
                >
                  {error ? (
                    <View
                      style={{
                        gap: theme.spacing.xs,
                        padding: theme.spacing.md,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: 'rgba(239, 68, 68, 0.18)',
                        backgroundColor: theme.colors.errorSubtle,
                      }}
                    >
                      <Text style={{ color: theme.colors.error, fontSize: 13, fontWeight: '800' }}>
                        Could not set alert
                      </Text>
                      <Text style={{ color: theme.colors.error, fontSize: 13, lineHeight: 20 }}>
                        {error}
                      </Text>
                    </View>
                  ) : null}

                  {success ? (
                    <View
                      style={{
                        gap: theme.spacing.xs,
                        padding: theme.spacing.md,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: '#99F6E4',
                        backgroundColor: theme.colors.accentSubtle,
                      }}
                    >
                      <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '800' }}>
                        Alert created
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {success}
                      </Text>
                    </View>
                  ) : null}

                  <View
                    style={{
                      flexDirection: 'row',
                      gap: theme.spacing.sm,
                    }}
                  >
                  <View style={{ flex: 1 }}>
                    <AppButton fullWidth variant="ghost" onPress={close}>
                      Cancel
                    </AppButton>
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppButton fullWidth loading={submitting} onPress={submit}>
                      Set alert
                    </AppButton>
                  </View>
                  </View>
                </View>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  )
}
