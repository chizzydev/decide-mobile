import { useState } from 'react'
import { Modal, Pressable, Text, View, type GestureResponderEvent } from 'react-native'
import { useRouter } from 'expo-router'

import { AppButton } from '@/components/ui/AppButton'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'

interface SavePhoneButtonProps {
  phoneId: number
  phoneName: string
  variant?: 'floating' | 'inline'
}

const HeartIcon = () => (
  <Text
    style={{
      color: theme.colors.inkMuted,
      fontSize: 16,
      lineHeight: 18,
      fontWeight: '700',
    }}
    accessibilityElementsHidden
    importantForAccessibility="no"
  >
    ♡
  </Text>
)

export const SavePhoneButton = ({
  phoneId,
  phoneName,
  variant = 'floating',
}: SavePhoneButtonProps) => {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const hydrated = useAuthStore((state) => state.hydrated)
  const [open, setOpen] = useState(false)
  const capabilityCopy = getMobileCapabilityCopy('saved_sync', Boolean(user))

  const openSheet = (event?: GestureResponderEvent) => {
    event?.stopPropagation()
    setOpen(true)
  }

  const closeSheet = () => setOpen(false)
  const hasSession = Boolean(user)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasSession
            ? `Save ${phoneName} for later`
            : `Sign in to save ${phoneName}`
        }
        onPress={openSheet}
        style={({ pressed }) =>
          variant === 'floating'
            ? {
                width: 36,
                height: 36,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: theme.radii.pill,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: 'rgba(255,255,255,0.92)',
                shadowColor: '#0F172A',
                shadowOpacity: 0.08,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
                opacity: pressed ? 0.92 : 1,
              }
            : {
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.xs,
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: theme.colors.surface,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                opacity: pressed ? 0.94 : 1,
              }
        }
      >
        <Text
          style={{
            color: theme.colors.inkMuted,
            fontSize: 16,
            lineHeight: 18,
            fontWeight: '700',
          }}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {'\u2661'}
        </Text>
        {variant === 'inline' ? (
          <Text
            style={{
              color: theme.colors.ink,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Save for later
          </Text>
        ) : null}
      </Pressable>

      <Modal
        animationType="slide"
        transparent
        visible={open}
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
                {hasSession ? (
                  <>
                    <View style={{ flex: 1 }}>
                      <AppButton fullWidth variant="ghost" onPress={closeSheet}>
                        Close
                      </AppButton>
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppButton
                        fullWidth
                        variant="secondary"
                        onPress={() => {
                          closeSheet()
                          router.push('/saved')
                        }}
                      >
                        Open saved
                      </AppButton>
                    </View>
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </View>
            ) : null}

            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, lineHeight: 18 }}>
              Phone #{phoneId} stays untouched for now. This preserves the real Decide save entry point without pretending secure mobile saved sync is already live.
            </Text>
          </View>
        </View>
      </Modal>
    </>
  )
}
