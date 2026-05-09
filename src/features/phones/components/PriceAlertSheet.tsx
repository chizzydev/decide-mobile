import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import {
  KeyboardAvoidingView,
  Linking,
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

import {
  createAlertPremiumCheckout,
  createPriceAlert,
  getMyAlertEntitlement,
  verifyAlertPremiumCheckout,
} from '@/api/alerts'
import { myPriceAlertsQueryKey } from '@/api/alerts'
import { watchlistQueryKey } from '@/api/saved'
import { AppButton } from '@/components/ui/AppButton'
import { STORE_LABELS } from '@/constants/assistant'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import { AlertEntitlement, PriceAlert, StoreType } from '@/types/domain'
import { formatFullNaira } from '@/utils/formatNaira'

interface PriceAlertSheetProps {
  phoneId: number
  phoneName: string
  variantId?: number | null
  variantLabel?: string | null
  redirectTo?: string
  lowestPrice?: number | null
  buttonLabel?: string
  buttonVariant?: 'primary' | 'secondary' | 'ghost'
  fullWidth?: boolean
  onSuccess?: (alert: PriceAlert) => void
}

const ALERT_PRO_PRICE_LABEL = 'N500 / 30 days'
const ALERT_PRO_BUTTON_LABEL = 'N500'

const ProToggleCard = ({
  enabled,
  disabled,
  title,
  description,
  tone,
  onPress,
}: {
  enabled: boolean
  disabled: boolean
  title: string
  description: string
  tone: 'smart' | 'marketplace'
  onPress: () => void
}) => {
  const activeColor = tone === 'marketplace' ? theme.colors.warning : theme.colors.accentBrand
  const activeBackground =
    tone === 'marketplace' ? theme.colors.warningSubtle : theme.colors.accentSubtle
  const inactiveBackground = disabled ? theme.colors.surfaceHigh : theme.colors.surface
  const borderColor = enabled
    ? activeColor
    : disabled
      ? theme.colors.stroke
      : theme.colors.strokeStrong

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: enabled, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        padding: theme.spacing.md,
        borderRadius: theme.radii.lg,
        borderWidth: 1,
        borderColor,
        backgroundColor: enabled ? activeBackground : inactiveBackground,
        opacity: disabled ? 0.72 : pressed ? 0.9 : 1,
        gap: theme.spacing.xs,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm }}>
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: theme.radii.sm,
            borderWidth: 2,
            borderColor: enabled ? activeColor : theme.colors.strokeStrong,
            backgroundColor: enabled ? activeColor : theme.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 1,
          }}
        >
          {enabled ? (
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', lineHeight: 18 }}>
              ✓
            </Text>
          ) : null}
        </View>

        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '900' }}>
            {title}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
            {description}
          </Text>
          <Text
            style={{
              color: disabled ? theme.colors.inkMuted : activeColor,
              fontSize: 11,
              fontWeight: '800',
            }}
          >
            {disabled
              ? `Upgrade for ${ALERT_PRO_BUTTON_LABEL} to use this`
              : enabled
                ? 'Enabled - tap to turn off'
                : 'Tap to enable'}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

export const PriceAlertSheet = ({
  phoneId,
  phoneName,
  variantId,
  variantLabel,
  redirectTo = '/phones',
  lowestPrice,
  buttonLabel = 'Set price alert',
  buttonVariant = 'secondary',
  fullWidth = true,
  onSuccess,
}: PriceAlertSheetProps) => {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userEmail = user?.email ?? null
  const [open, setOpen] = useState(false)
  const [targetPrice, setTargetPrice] = useState('')
  const [store, setStore] = useState<'' | StoreType>('')
  const [nearbyDealsEnabled, setNearbyDealsEnabled] = useState(false)
  const [marketplaceAlertsEnabled, setMarketplaceAlertsEnabled] = useState(false)
  const [entitlement, setEntitlement] = useState<AlertEntitlement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [upgradeLoading, setUpgradeLoading] = useState(false)
  const [pendingReference, setPendingReference] = useState<string | null>(null)
  const isSignedIn = Boolean(userEmail)
  const isPro = entitlement?.plan === 'premium'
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
    setNearbyDealsEnabled(false)
    setMarketplaceAlertsEnabled(false)
    setError(null)
    setSuccess(null)
    setSubmitting(false)
    setPendingReference(null)
  }

  const close = () => {
    setOpen(false)
    setError(null)
  }

  const loadEntitlement = async () => {
    if (!isSignedIn) return

    try {
      const nextEntitlement = await getMyAlertEntitlement()
      setEntitlement(nextEntitlement)
      setNearbyDealsEnabled(nextEntitlement.smart_nearby_alerts_enabled)
    } catch {
      setEntitlement(null)
    }
  }

  const startUpgrade = async () => {
    if (!isSignedIn) {
      setError('Sign in to upgrade to Alert Pro.')
      return
    }

    setError(null)
    setSuccess(null)
    setUpgradeLoading(true)

    try {
      const checkout = await createAlertPremiumCheckout()
      setPendingReference(checkout.reference)
      await Linking.openURL(checkout.checkout_url)
      setSuccess(
        'Complete the payment page, then return here and tap Refresh Pro status.'
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Alert Pro checkout.')
    } finally {
      setUpgradeLoading(false)
    }
  }

  const refreshProStatus = async () => {
    if (!pendingReference) {
      await loadEntitlement()
      return
    }

    setUpgradeLoading(true)
    setError(null)

    try {
      const result = await verifyAlertPremiumCheckout(pendingReference)
      setEntitlement(result.entitlement)

      if (result.entitlement.plan === 'premium') {
        setNearbyDealsEnabled(true)
        setSuccess('Alert Pro is active. Smart Nearby Alerts and Jiji leads are unlocked.')
        setPendingReference(null)
      } else {
        setSuccess('Payment is not confirmed yet. Give it a moment, then refresh again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not refresh Alert Pro status.')
    } finally {
      setUpgradeLoading(false)
    }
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
      const alert = await createPriceAlert({
        phone_id: normalizedPhoneId,
        variant_id: variantId ?? undefined,
        target_price: parsedTargetPrice,
        store: store || undefined,
        nearby_deals_enabled: nearbyDealsEnabled,
        marketplace_alerts_enabled: marketplaceAlertsEnabled || store === 'jiji',
        max_above_target_percent: nearbyDealsEnabled ? 15 : 0,
      })

      await queryClient.invalidateQueries({
        queryKey: myPriceAlertsQueryKey(user?.id),
      })
      await queryClient.invalidateQueries({
        queryKey: watchlistQueryKey(user?.id),
      })

      onSuccess?.(alert)

      setSuccess(
        `Decide will email ${userEmail} when ${phoneName} drops to ${formatFullNaira(parsedTargetPrice)}${store ? ` on ${STORE_LABELS[store] ?? store}` : ' on any trusted store'}.`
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
          void loadEntitlement()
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
                  {variantLabel ? (
                    <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
                      Tracking variant: {variantLabel}
                    </Text>
                  ) : null}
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
                        Free Launch
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        1 exact trusted-store alert. Alert Pro is {ALERT_PRO_PRICE_LABEL}
                        and unlocks 10 active alerts, Smart Nearby Alerts, and Jiji marketplace leads.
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
                        {isPro ? 'Alert Pro' : 'Free Launch'}
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {isPro
                          ? '10 active alerts, Smart Nearby matches, and optional Jiji marketplace leads.'
                          : `1 exact trusted-store alert. Alert Pro is ${ALERT_PRO_PRICE_LABEL} and unlocks smarter phone-buying alerts.`}
                      </Text>
                      {!isPro ? (
                        <View
                          style={{
                            gap: 3,
                            padding: theme.spacing.sm,
                            borderRadius: theme.radii.md,
                            borderWidth: 1,
                            borderColor: '#99F6E4',
                            backgroundColor: theme.colors.accentSubtle,
                          }}
                        >
                          <Text style={{ color: theme.colors.accentBrand, fontSize: 11, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' }}>
                            Alert Pro price
                          </Text>
                          <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
                            {ALERT_PRO_BUTTON_LABEL}{' '}
                            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, fontWeight: '800' }}>
                              / 30 days
                            </Text>
                          </Text>
                        </View>
                      ) : null}
                      {!isPro ? (
                        <AppButton
                          variant="secondary"
                          loading={upgradeLoading}
                          onPress={startUpgrade}
                        >
                          Upgrade for {ALERT_PRO_BUTTON_LABEL}
                        </AppButton>
                      ) : null}
                      {pendingReference ? (
                        <AppButton
                          variant="ghost"
                          loading={upgradeLoading}
                          onPress={refreshProStatus}
                        >
                          Refresh Pro status
                        </AppButton>
                      ) : null}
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
                          { label: 'Any trusted store', value: '' },
                          { label: 'Jumia', value: 'jumia' },
                          { label: 'Slot', value: 'slot' },
                          { label: 'Jiji Pro', value: 'jiji', proOnly: true },
                        ].map((option) => {
                          const active = store === option.value
                          const disabled = option.proOnly && !isPro
                          return (
                            <Pressable
                              key={option.label}
                              disabled={disabled}
                              onPress={() => setStore(option.value as '' | StoreType)}
                            >
                              <Text
                                style={{
                                  paddingHorizontal: 12,
                                  paddingVertical: 8,
                                  borderRadius: theme.radii.pill,
                                  borderWidth: 1,
                                  borderColor: active ? theme.colors.accentBrand : theme.colors.stroke,
                                  backgroundColor: active ? theme.colors.accentSubtle : theme.colors.surface,
                                  color: disabled
                                    ? theme.colors.inkMuted
                                    : active
                                      ? theme.colors.accentBrand
                                      : theme.colors.inkSoft,
                                  opacity: disabled ? 0.6 : 1,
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
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
                        Jiji is an Alert Pro marketplace lead, not a trusted Jumia/Slot price.
                      </Text>
                    </View>

                    <View
                      style={{
                        gap: theme.spacing.sm,
                        padding: theme.spacing.md,
                        borderRadius: theme.radii.lg,
                        borderWidth: 1,
                        borderColor: theme.colors.stroke,
                        backgroundColor: theme.colors.surface,
                      }}
                    >
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                        Alert Pro intelligence
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        Smart Nearby Alerts notify you when this phone or a better nearby alternative becomes worth checking.
                      </Text>

                      <ProToggleCard
                        enabled={nearbyDealsEnabled}
                        disabled={!isPro}
                        title="Smart Nearby Alerts"
                        description="Better nearby options up to 15% above target, capped at 3 smart notifications per week."
                        tone="smart"
                        onPress={() => setNearbyDealsEnabled((value) => !value)}
                      />

                      <ProToggleCard
                        enabled={marketplaceAlertsEnabled}
                        disabled={!isPro}
                        title="Jiji marketplace leads"
                        description="Opt into cheaper seller-led opportunities with Decide's risk wording."
                        tone="marketplace"
                        onPress={() => setMarketplaceAlertsEnabled((value) => !value)}
                      />

                      {!isPro ? (
                        <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
                          Locked for Free Launch. Upgrade for {ALERT_PRO_BUTTON_LABEL} to enable Smart Nearby and Jiji.
                          Alert Pro lasts {ALERT_PRO_PRICE_LABEL.replace('N500 / ', '')}.
                        </Text>
                      ) : null}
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
