import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Pressable, Text, TextInput, View } from 'react-native'

import { decide } from '@/api/agent'
import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

const inputStyle = {
  paddingHorizontal: theme.spacing.md,
  paddingVertical: 14,
  borderRadius: theme.radii.card,
  backgroundColor: theme.colors.surface,
  borderWidth: 1,
  borderColor: theme.colors.stroke,
  color: theme.colors.ink,
  fontSize: 16,
} as const

const buttonStyle = {
  padding: theme.spacing.md,
  borderRadius: theme.radii.card,
  backgroundColor: theme.colors.accentDeep,
} as const

const buttonTextStyle = {
  color: '#FFFFFF',
  fontWeight: '700',
  textAlign: 'center',
} as const

export default function CompareScreen() {
  const [phoneA, setPhoneA] = useState('Samsung Galaxy S23 Ultra')
  const [phoneB, setPhoneB] = useState('OnePlus 15R')

  const compareMutation = useMutation({
    mutationFn: decide,
  })

  return (
    <AppScreen
      title="Compare"
      subtitle="This currently uses your natural-language agent endpoint, so the mobile compare flow stays aligned with the same resolution logic as the web app."
    >
      <View style={{ gap: theme.spacing.md }}>
        <TextInput
          value={phoneA}
          onChangeText={setPhoneA}
          placeholder="First phone"
          placeholderTextColor={theme.colors.inkSoft}
          style={inputStyle}
        />
        <TextInput
          value={phoneB}
          onChangeText={setPhoneB}
          placeholder="Second phone"
          placeholderTextColor={theme.colors.inkSoft}
          style={inputStyle}
        />
        <Pressable
          onPress={() => compareMutation.mutate({ message: `${phoneA} vs ${phoneB}` })}
          style={buttonStyle}
        >
          <Text style={buttonTextStyle}>
            {compareMutation.isPending ? 'Comparing...' : 'Compare phones'}
          </Text>
        </Pressable>
      </View>

      {compareMutation.isError ? (
        <Text style={{ color: theme.colors.warning }}>
          {(compareMutation.error as Error).message}
        </Text>
      ) : null}

      {compareMutation.data?.presentation ? (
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
            {compareMutation.data.presentation.title}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
            {compareMutation.data.presentation.summary}
          </Text>
        </View>
      ) : null}
    </AppScreen>
  )
}
