import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Pressable, Text, TextInput, View } from 'react-native'

import { decide } from '@/api/agent'
import { PhoneCard } from '@/components/phone/PhoneCard'
import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function AiScreen() {
  const [message, setMessage] = useState('best phone around 700k to 900k for gaming')

  const decideMutation = useMutation({
    mutationFn: decide,
  })

  const presentation = decideMutation.data?.presentation
  const primaryPhone = presentation?.primary_phone

  return (
    <AppScreen
      title="Ask Decide AI"
      subtitle="This screen hits the exact `/api/v1/agent/decide` route your web experience already depends on."
    >
      <View style={{ gap: theme.spacing.md }}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          multiline
          placeholder="Describe your budget and what you need the phone for..."
          placeholderTextColor={theme.colors.inkSoft}
          style={{
            minHeight: 120,
            textAlignVertical: 'top',
            paddingHorizontal: theme.spacing.md,
            paddingVertical: 14,
            borderRadius: theme.radii.card,
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            color: theme.colors.ink,
            fontSize: 16,
          }}
        />
        <Pressable
          onPress={() => decideMutation.mutate({ message })}
          style={{
            padding: theme.spacing.md,
            borderRadius: theme.radii.card,
            backgroundColor: theme.colors.accentDeep,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>
            {decideMutation.isPending ? 'Thinking...' : 'Get recommendation'}
          </Text>
        </Pressable>
      </View>

      {decideMutation.isError ? (
        <Text style={{ color: theme.colors.warning }}>
          {(decideMutation.error as Error).message}
        </Text>
      ) : null}

      {presentation ? (
        <View style={{ gap: theme.spacing.md }}>
          <View
            style={{
              padding: theme.spacing.lg,
              borderRadius: theme.radii.card,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              gap: theme.spacing.sm,
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: '700', color: theme.colors.ink }}>
              {presentation.title}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
              {presentation.summary}
            </Text>
          </View>

          {primaryPhone ? (
            <PhoneCard
              phone={{
                id: 0,
                name: primaryPhone.name,
                slug: primaryPhone.slug,
                brand_name: primaryPhone.tag ?? 'Recommended',
                image_url: primaryPhone.image_url,
                os_type: 'android',
                released_year: null,
                score_battery: 0,
                score_camera: 0,
                score_performance: 0,
                score_build: 0,
                score_value: 0,
                gray_market_risk: 'low',
                gray_market_note: null,
                local_support_note: null,
                lowest_price_ngn: primaryPhone.price_ngn,
              }}
              caption={primaryPhone.reason}
            />
          ) : null}

          {presentation.reasons.length > 0 ? (
            <View style={{ gap: theme.spacing.sm }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
                Why this works
              </Text>
              {presentation.reasons.map((reason) => (
                <Text key={reason} style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
                  • {reason}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </AppScreen>
  )
}
