import { PropsWithChildren, ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Link } from 'expo-router'

import { theme } from '@/constants/theme'

interface AuthScreenFrameProps extends PropsWithChildren {
  title: string
  subtitle: string
  footer?: ReactNode
}

export const AuthScreenFrame = ({
  title,
  subtitle,
  footer,
  children,
}: AuthScreenFrameProps) => {
  const { height } = useWindowDimensions()
  const shouldTopAlign = Platform.OS === 'android' || height < 860

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: shouldTopAlign ? 'flex-start' : 'center',
            paddingHorizontal: theme.spacing.md,
            paddingTop: shouldTopAlign ? theme.spacing.md : theme.spacing.xxl,
            paddingBottom: shouldTopAlign ? theme.spacing.xxl + 140 : theme.spacing.xxl,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 420,
              alignSelf: 'center',
              gap: theme.spacing.xl,
            }}
          >
            <View
              style={{
                alignItems: 'center',
                gap: shouldTopAlign ? 2 : theme.spacing.xs,
              }}
            >
              <Link href="/" asChild>
                <Text
                  style={{
                    fontSize: 30,
                    fontWeight: '900',
                    letterSpacing: -0.6,
                  }}
                >
                  <Text style={{ color: theme.colors.ink }}>deci</Text>
                  <Text style={{ color: theme.colors.accentBrand }}>de</Text>
                </Text>
              </Link>
              <Text
                style={{
                  textAlign: 'center',
                  fontSize: shouldTopAlign ? 22 : 24,
                  fontWeight: '900',
                  letterSpacing: -0.4,
                  color: theme.colors.ink,
                }}
              >
                {title}
              </Text>
              <Text
                style={{
                  textAlign: 'center',
                  fontSize: 14,
                  lineHeight: 20,
                  color: theme.colors.inkSoft,
                  maxWidth: 320,
                }}
              >
                {subtitle}
              </Text>
            </View>

            {children}

            {footer ? <View style={{ alignItems: 'center' }}>{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
