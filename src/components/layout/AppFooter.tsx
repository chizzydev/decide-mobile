import { Linking, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { env } from '@/config/env'
import { theme } from '@/constants/theme'

const websiteUrl = env.webAppBaseUrl
const supportEmail = env.supportEmail

const socialLinks = [
  { label: 'X', url: env.socialXUrl },
  { label: 'WhatsApp', url: env.socialWhatsAppUrl },
  { label: 'Facebook', url: env.socialFacebookUrl },
].filter((link) => Boolean(link.url))

const FooterLink = ({
  label,
  onPress,
}: {
  label: string
  onPress: () => void
}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={({ pressed }) => ({
      opacity: pressed ? 0.75 : 1,
      paddingVertical: 4,
      paddingRight: theme.spacing.sm,
    })}
  >
    <Text style={{ color: '#A9BED8', fontSize: 14, fontWeight: '800' }}>
      {label}
    </Text>
  </Pressable>
)

const LegalLink = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={({ pressed }) => ({
      opacity: pressed ? 0.75 : 1,
      paddingVertical: 2,
    })}
  >
    <Text style={{ color: '#7186A4', fontSize: 12, fontWeight: '700' }}>{label}</Text>
  </Pressable>
)

const SocialLink = ({ label, url }: { label: string; url: string }) => (
  <Pressable
    accessibilityRole="link"
    accessibilityLabel={`Open Decide on ${label}`}
    onPress={() => void Linking.openURL(url)}
    style={({ pressed }) => ({
      opacity: pressed ? 0.75 : 1,
      minHeight: 36,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(169, 190, 216, 0.18)',
      borderRadius: 8,
      paddingHorizontal: theme.spacing.sm,
    })}
  >
    <Text style={{ color: '#D9E6F7', fontSize: 12, fontWeight: '900' }}>{label}</Text>
  </Pressable>
)

export const AppFooter = () => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const isCompact = width < 768

  return (
    <View
      style={{
        width: '100%',
        backgroundColor: '#1D2939',
        paddingTop: theme.spacing.xl,
        paddingBottom: theme.spacing.xl + insets.bottom,
        paddingHorizontal: isCompact ? theme.spacing.md : theme.spacing.lg,
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: isCompact ? undefined : 960,
          alignSelf: 'center',
          gap: theme.spacing.xl,
        }}
      >
        <View
          style={{
            flexDirection: isCompact ? 'column' : 'row',
            gap: theme.spacing.xl,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flex: 1.2, gap: theme.spacing.md }}>
            <Text style={{ fontSize: 24, fontWeight: '900' }}>
              <Text style={{ color: '#FFFFFF' }}>deci</Text>
              <Text style={{ color: theme.colors.accentBrand }}>de</Text>
            </Text>
            <Text style={{ color: '#A9BED8', fontSize: 14, lineHeight: 22 }}>
              Nigeria's smartest phone advisor. Get the right phone for your budget and
              lifestyle with real Nigerian prices, Jiji context, alerts, and gray-market warnings.
            </Text>
            <Text style={{ color: '#7186A4', fontSize: 12, lineHeight: 19 }}>
              Prices are tracked from Nigerian store listings and updated as checks are available.
              Always verify seller, variant, condition, warranty, IMEI, and final handoff before paying.
            </Text>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Email Decide support at ${supportEmail}`}
              onPress={() => void Linking.openURL(`mailto:${supportEmail}`)}
            >
              <Text style={{ color: '#5EEAD4', fontSize: 13, fontWeight: '900' }}>
                {supportEmail}
              </Text>
            </Pressable>
            {socialLinks.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
                {socialLinks.map((link) => (
                  <SocialLink key={link.label} label={link.label} url={link.url} />
                ))}
              </View>
            ) : null}
          </View>

          <View style={{ flex: 1, flexDirection: 'row', gap: theme.spacing.xl }}>
            <View style={{ flex: 1, gap: theme.spacing.sm }}>
              <Text
                style={{
                  color: '#7186A4',
                  fontSize: 11,
                  fontWeight: '900',
                  letterSpacing: 1.6,
                  textTransform: 'uppercase',
                }}
              >
                Product
              </Text>
              <FooterLink label="Find my phone" onPress={() => router.push('/assistant' as never)} />
              <FooterLink label="Should I buy this?" onPress={() => router.push('/analyze' as never)} />
              <FooterLink label="Browse phones" onPress={() => router.push('/phones' as never)} />
              <FooterLink label="Deals today" onPress={() => router.push('/deals/today' as never)} />
              <FooterLink label="Visit website" onPress={() => void Linking.openURL(websiteUrl)} />
            </View>

            <View style={{ flex: 1, gap: theme.spacing.sm }}>
              <Text
                style={{
                  color: '#7186A4',
                  fontSize: 11,
                  fontWeight: '900',
                  letterSpacing: 1.6,
                  textTransform: 'uppercase',
                }}
              >
                Support
              </Text>
              <FooterLink label="Price alerts" onPress={() => router.push('/alerts' as never)} />
              <FooterLink label="Watchlist" onPress={() => router.push('/saved' as never)} />
              <FooterLink label="How it works" onPress={() => router.push('/how-it-works' as never)} />
              <FooterLink label="About Decide" onPress={() => router.push('/about' as never)} />
              <FooterLink label="Compare phones" onPress={() => router.push('/compare' as never)} />
            </View>
          </View>
        </View>

        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: 'rgba(169, 190, 216, 0.18)',
            paddingTop: theme.spacing.md,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.spacing.md,
          }}
        >
          <Text style={{ color: '#7186A4', fontSize: 12, flexShrink: 1 }}>
            © 2026 Decide. Built for Nigerians.
          </Text>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            <LegalLink label="Privacy Policy" onPress={() => router.push('/privacy' as never)} />
            <LegalLink label="Terms of Use" onPress={() => router.push('/terms' as never)} />
          </View>
        </View>
      </View>
    </View>
  )
}
