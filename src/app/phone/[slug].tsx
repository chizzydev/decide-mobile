import { Redirect, useLocalSearchParams } from 'expo-router'

export default function LegacyPhoneDetailRoute() {
  const params = useLocalSearchParams<{ slug: string }>()
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug

  if (!slug) {
    return <Redirect href="/phones" />
  }

  return <Redirect href={{ pathname: '/phones/[slug]', params: { slug } }} />
}
