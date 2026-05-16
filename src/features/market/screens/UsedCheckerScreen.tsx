import { useState } from 'react'
import { useRouter } from 'expo-router'
import { Text, TextInput, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import {
  commonUsedPhoneRisks,
  usedRiskToneLabel,
  UsedPhoneRiskIndicator,
} from '@/utils/usedPhoneRisk'

const CHECKS = [
  'IMEI matches the phone, box, and online check.',
  'No account lock, Find My/iCloud lock, FRP lock, or unknown owner profile.',
  'Calls, mobile data, cameras, speakers, vibration, charging, and biometrics all work.',
  'Screen has no green lines, ghost touch, dead zones, heavy burn-in, or suspicious replacement signs.',
  'Seller allows enough time to inspect and gives receipt, ID, or a reasonable return window.',
]

const usedRiskColors = (tone: UsedPhoneRiskIndicator['tone']) => {
  if (tone === 'danger') {
    return { borderColor: '#FECACA', backgroundColor: '#FEF2F2', textColor: theme.colors.error }
  }
  if (tone === 'caution') {
    return { borderColor: '#FDE68A', backgroundColor: theme.colors.warningSubtle, textColor: theme.colors.warning }
  }
  if (tone === 'safer') {
    return { borderColor: '#99F6E4', backgroundColor: theme.colors.accentSubtle, textColor: theme.colors.accentBrand }
  }
  return { borderColor: theme.colors.stroke, backgroundColor: theme.colors.surfaceHigh, textColor: theme.colors.inkMuted }
}

const RiskIndicatorCard = ({ item }: { item: UsedPhoneRiskIndicator }) => {
  const colors = usedRiskColors(item.tone)

  return (
    <SurfaceCard
      style={{
        gap: 5,
        borderColor: colors.borderColor,
        backgroundColor: colors.backgroundColor,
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
        <Text style={{ flex: 1, color: theme.colors.ink, fontSize: 14, fontWeight: '900' }}>
          {item.title}
        </Text>
        <Text
          style={{
            color: colors.textColor,
            fontSize: 10,
            fontWeight: '900',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}
        >
          {usedRiskToneLabel(item.tone)}
        </Text>
      </View>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {item.detail}
      </Text>
    </SurfaceCard>
  )
}

export const UsedCheckerScreen = () => {
  const router = useRouter()
  const [offer, setOffer] = useState('')

  return (
    <AppScreen
      eyebrow="Used phone checker"
      title="Buying tokunbo or used?"
      subtitle="Use this before paying when the real risk is seller trust, converted hardware, hidden locks, or a too-good-to-be-true offer."
    >
      <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle, borderColor: '#99F6E4' }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
          Start with the exact offer
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          Paste the model, storage, seller price, and anything suspicious. Decide can hand this to the AI Agent for a safer buyer read.
        </Text>
        <TextInput
          value={offer}
          onChangeText={setOffer}
          multiline
          placeholder="Example: UK used iPhone 13 Pro Max 256GB for 520k, Face ID working, battery 84%"
          placeholderTextColor={theme.colors.inkMuted}
          style={{
            minHeight: 112,
            borderRadius: theme.radii.xl,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            backgroundColor: theme.colors.surface,
            color: theme.colors.ink,
            fontSize: 14,
            lineHeight: 21,
            padding: theme.spacing.md,
            textAlignVertical: 'top',
          }}
        />
        <AppButton
          fullWidth
          onPress={() =>
            router.push({
              pathname: '/assistant',
              params: {
                mode: 'agent',
                prompt: offer.trim()
                  ? `Check this used phone offer for Nigeria: ${offer.trim()}`
                  : 'Help me check a used phone offer in Nigeria before I pay.',
              },
            })
          }
        >
          Ask AI Agent to check it
        </AppButton>
      </SurfaceCard>

      <SurfaceCard style={{ gap: theme.spacing.md, borderColor: '#FDE68A', backgroundColor: '#FFFBEB' }}>
        <View style={{ gap: 4 }}>
          <Text
            style={{
              color: '#B45309',
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 0.8,
              textTransform: 'uppercase',
            }}
          >
            Scam and risk signals
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
            Watch these before you meet
          </Text>
        </View>
        <View style={{ gap: theme.spacing.sm }}>
          {commonUsedPhoneRisks.map((item) => (
            <RiskIndicatorCard key={`${item.title}-${item.tone}`} item={item} />
          ))}
        </View>
      </SurfaceCard>

      <SurfaceCard style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          <InlinePill label="IMEI" tone="accent" />
          <InlinePill label="Locks" tone="accent" />
          <InlinePill label="Screen" tone="accent" />
          <InlinePill label="Seller proof" tone="accent" />
        </View>
        <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
          Minimum checks before payment
        </Text>
        {CHECKS.map((check) => (
          <Text key={check} style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            {'\u2022'} {check}
          </Text>
        ))}
      </SurfaceCard>

      <SurfaceCard style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '900' }}>
          If you already know the model
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          Open the model detail page from Browse, then use its model-specific used guide for brand and hardware-specific risks.
        </Text>
        <AppButton fullWidth variant="secondary" onPress={() => router.push('/phones')}>
          Browse phones
        </AppButton>
      </SurfaceCard>
    </AppScreen>
  )
}
