import { usePathname, useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppButton } from '@/components/ui/AppButton'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'

const PhonePlaceholder = () => (
  <View
    style={{
      width: 16,
      height: 20,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: theme.colors.strokeStrong,
    }}
  />
)

export const CompareTray = () => {
  const pathname = usePathname()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const phones = useCompareStore((state) => state.phones)
  const isVisible = useCompareStore((state) => state.isVisible)
  const removePhone = useCompareStore((state) => state.removePhone)
  const clearAll = useCompareStore((state) => state.clearAll)
  const isTrayFull = useCompareStore((state) => state.isTrayFull())
  const getFilledSlots = useCompareStore((state) => state.getFilledSlots)

  const hideOnPath =
    pathname.startsWith('/compare') ||
    pathname.startsWith('/saved') ||
    pathname.startsWith('/alerts') ||
    pathname.startsWith('/account')

  if (!isVisible || hideOnPath) return null

  const filledSlots = getFilledSlots()
  const bottomOffset = insets.bottom + 70
  const [phoneA, phoneB] = phones
  const helperText =
    filledSlots.length === 2
      ? 'Ready to judge these side by side.'
      : filledSlots.length === 1
        ? 'Add one more phone from Browse, Detail, or Assistant.'
        : 'Pick phones across Decide and they will stay here.'

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: theme.spacing.md,
        right: theme.spacing.md,
        bottom: bottomOffset,
        zIndex: 100,
        elevation: 12,
      }}
    >
      <View
        style={{
          borderRadius: theme.radii.xl,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          backgroundColor: theme.colors.surface,
          padding: theme.spacing.md,
          gap: theme.spacing.sm,
          shadowColor: '#0F172A',
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: theme.spacing.sm,
          }}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                letterSpacing: 0.4,
                color: theme.colors.inkMuted,
                textTransform: 'uppercase',
              }}
            >
              Compare tray
            </Text>
            <Text style={{ fontSize: 12, color: theme.colors.inkSoft }}>
              {helperText}
            </Text>
          </View>
          {filledSlots.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={clearAll}
              style={({ pressed }) => ({
                minHeight: 36,
                minWidth: 64,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: theme.radii.lg,
                backgroundColor: theme.colors.surfaceHigh,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                flexShrink: 0,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.inkSoft }}>
                Clear
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={{ gap: theme.spacing.xs }}>
          {[0, 1].map((index) => {
            const phone = phones[index]

            return (
              <View
                key={index}
                style={{
                  minHeight: 44,
                  borderRadius: theme.radii.lg,
                  borderWidth: 1,
                  borderStyle: phone ? 'solid' : 'dashed',
                  borderColor: phone ? theme.colors.strokeStrong : theme.colors.stroke,
                  backgroundColor: phone ? theme.colors.surfaceHigh : theme.colors.surface,
                  paddingHorizontal: theme.spacing.sm,
                  paddingVertical: theme.spacing.xs,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                }}
              >
                {phone ? (
                  <PhoneThumbnail
                    imageUrl={phone.image_url}
                    name={phone.name}
                    size={34}
                  />
                ) : (
                  <PhonePlaceholder />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: phone ? theme.colors.ink : theme.colors.inkMuted,
                    }}
                  >
                    {phone ? phone.name : 'Add a phone'}
                  </Text>
                  {phone ? (
                    <Text style={{ fontSize: 12, color: theme.colors.inkSoft }}>
                      {phone.brand_name}
                    </Text>
                  ) : null}
                </View>
                {phone ? (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={12}
                    onPress={() => removePhone(phone.slug)}
                    style={({ pressed }) => ({
                      minHeight: 36,
                      minWidth: 76,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: theme.radii.lg,
                      backgroundColor: theme.colors.surface,
                      borderWidth: 1,
                      borderColor: theme.colors.stroke,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.inkMuted }}>
                      Remove
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant={isTrayFull ? 'primary' : 'secondary'}
              onPress={() =>
                isTrayFull
                  ? router.push({
                      pathname: '/compare',
                      params:
                        phoneA?.slug && phoneB?.slug
                          ? { slug_a: phoneA.slug, slug_b: phoneB.slug }
                          : undefined,
                    })
                  : router.push('/phones')
              }
            >
              {isTrayFull ? 'Compare now' : filledSlots.length === 1 ? 'Add one more' : 'Browse phones'}
            </AppButton>
          </View>
          {filledSlots.length > 0 ? (
            <View style={{ flex: 1 }}>
              <AppButton fullWidth variant="ghost" onPress={() => router.push('/assistant')}>
                Open Assistant
              </AppButton>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  )
}



