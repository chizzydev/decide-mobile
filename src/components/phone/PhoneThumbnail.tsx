import { useEffect, useMemo, useState } from 'react'
import { Image, Text, View } from 'react-native'

import { env } from '@/config/env'
import { theme } from '@/constants/theme'

interface PhoneThumbnailProps {
  imageUrl: string | null
  name: string
  size?: number
  featured?: boolean
}

const PRODUCTION_WEB_APP_URL = 'https://www.decide.com.ng'

const toOrigin = (value: string) => {
  try {
    return new URL(value).origin
  } catch {
    return ''
  }
}

const getDerivedLocalWebUrl = () => {
  const apiOrigin = toOrigin(env.apiBaseUrl)
  if (!apiOrigin) return ''

  return apiOrigin.replace(/:3001$/, ':3000')
}

const getAndroidEmulatorWebUrl = () => {
  const apiOrigin = toOrigin(env.apiBaseUrl)
  if (!apiOrigin) return ''

  const apiUrl = new URL(apiOrigin)
  if (apiUrl.hostname !== '127.0.0.1' && apiUrl.hostname !== 'localhost') return ''

  return `${apiUrl.protocol}//10.0.2.2:3000`
}

const unique = (values: Array<string | null | undefined>) => {
  const seen = new Set<string>()

  return values.filter((value): value is string => {
    if (!value || seen.has(value)) return false
    seen.add(value)
    return true
  })
}

const resolveImageCandidates = (imageUrl: string | null) => {
  if (!imageUrl) return []
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return [imageUrl]
  if (!imageUrl.startsWith('/')) return [imageUrl]

  return unique([
    env.webAppBaseUrl ? `${env.webAppBaseUrl}${imageUrl}` : null,
    getDerivedLocalWebUrl() ? `${getDerivedLocalWebUrl()}${imageUrl}` : null,
    getAndroidEmulatorWebUrl() ? `${getAndroidEmulatorWebUrl()}${imageUrl}` : null,
    `${PRODUCTION_WEB_APP_URL}${imageUrl}`,
  ])
}

export const PhoneThumbnail = ({
  imageUrl,
  name,
  size = 96,
  featured = false,
}: PhoneThumbnailProps) => {
  const imageCandidates = useMemo(() => resolveImageCandidates(imageUrl), [imageUrl])
  const [candidateIndex, setCandidateIndex] = useState(0)
  const resolvedImageUrl = imageCandidates[candidateIndex] ?? null
  const hasRealImage = Boolean(resolvedImageUrl && !resolvedImageUrl.includes('placeholder'))

  useEffect(() => {
    setCandidateIndex(0)
  }, [imageUrl])

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radii.xl,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        backgroundColor: featured ? theme.colors.accentSubtle : theme.colors.surface,
        overflow: 'hidden',
      }}
    >
      {hasRealImage ? (
        <Image
          source={{ uri: resolvedImageUrl ?? undefined }}
          style={{ width: size * 0.76, height: size * 0.76 }}
          resizeMode="contain"
          accessibilityLabel={name}
          onError={() => {
            setCandidateIndex((current) =>
              current + 1 < imageCandidates.length ? current + 1 : current
            )
          }}
        />
      ) : (
        <View
          style={{
            width: size * 0.76,
            height: size * 0.76,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radii.lg,
            backgroundColor: theme.colors.surfaceHigh,
          }}
        >
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: Math.max(11, size * 0.12),
              fontWeight: '700',
            }}
          >
            Phone
          </Text>
        </View>
      )}
    </View>
  )
}
