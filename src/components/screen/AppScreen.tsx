import { PropsWithChildren, useState } from 'react'
import { useRouter } from 'expo-router'
import {
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppFooter } from '@/components/layout/AppFooter'
import { FeedbackSheet } from '@/components/feedback/FeedbackSheet'
import { ShellAccountMenu } from '@/components/layout/ShellAccountMenu'
import { theme } from '@/constants/theme'

interface AppScreenProps extends PropsWithChildren {
  title: string
  subtitle?: string
  eyebrow?: string
  scrollable?: boolean
  contentStyle?: StyleProp<ViewStyle>
}

export const AppScreen = ({
  title,
  subtitle,
  eyebrow,
  scrollable = true,
  contentStyle,
  children,
}: AppScreenProps) => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const isCompact = width < 768
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const content = (
    <View
      style={[
        {
          width: '100%',
          maxWidth: isCompact ? undefined : 960,
          alignSelf: isCompact ? 'stretch' : 'center',
          paddingHorizontal: isCompact ? theme.spacing.md : theme.spacing.lg,
          paddingBottom: theme.spacing.xl,
          gap: theme.spacing.lg,
        },
        contentStyle,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to Decide home"
          onPress={() => router.push('/home' as never)}
          style={({ pressed }) => ({
            opacity: pressed ? 0.9 : 1,
          })}
        >
          <Text style={{ fontSize: 24, fontWeight: '900', letterSpacing: -0.6 }}>
            <Text style={{ color: theme.colors.ink }}>deci</Text>
            <Text style={{ color: theme.colors.accentBrand }}>de</Text>
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send feedback"
            onPress={() => setFeedbackOpen(true)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.75 : 1,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              borderRadius: theme.radii.md,
              paddingHorizontal: theme.spacing.sm,
              minHeight: 36,
              justifyContent: 'center',
              backgroundColor: theme.colors.surface,
            })}
          >
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '900' }}>
              Feedback
            </Text>
          </Pressable>
          <ShellAccountMenu />
        </View>
      </View>

      <View style={{ gap: theme.spacing.xs }}>
        {eyebrow ? (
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
        ) : null}
        <Text
          style={{
            fontSize: isCompact ? 28 : 32,
            lineHeight: isCompact ? 34 : 38,
            fontWeight: '800',
            color: theme.colors.ink,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontSize: 15,
              lineHeight: 22,
              color: theme.colors.inkSoft,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
    >
      {scrollable ? (
        <ScrollView
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: isCompact ? theme.spacing.md : theme.spacing.lg,
          }}
        >
          {content}
          <AppFooter />
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingTop: isCompact ? theme.spacing.md : theme.spacing.lg }}>
          {content}
          <AppFooter />
        </View>
      )}
      <FeedbackSheet visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </SafeAreaView>
  )
}
